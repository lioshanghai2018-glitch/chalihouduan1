from flask import Flask, request, jsonify, g
import sqlite3, os, random, string
from datetime import date, timedelta
from config import DATABASE

app = Flask(__name__)

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(exception):
    db = g.pop('db', None)
    if db: db.close()

@app.after_request
def after_request(response):
    response.headers.add('Access-Control-Allow-Origin', '*')
    response.headers.add('Access-Control-Allow-Headers', 'Content-Type')
    response.headers.add('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS')
    return response

def get_user_id():
    return int(request.headers.get('X-User-Id', 1))

# ========== 用户 ==========
@app.route('/api/user/login', methods=['POST'])
def login():
    data = request.json or {}
    code = data.get('code', '')
    openid = 'wx_' + (code or 'default')
    db = get_db()
    user = db.execute('SELECT * FROM users WHERE openid=?', (openid,)).fetchone()
    if not user:
        db.execute('INSERT INTO users (openid) VALUES (?)', (openid,))
        db.commit()
        user = db.execute('SELECT * FROM users WHERE openid=?', (openid,)).fetchone()
        expire = date.today() + timedelta(days=7)
        db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
                   (user['id'], 'trial', date.today().isoformat(), expire.isoformat()))
        for _ in range(3):
            code_str = ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
            db.execute('INSERT INTO redeem_codes (code, duration_days, owner_id, source) VALUES (?,?,?,?)',
                       (code_str, 21, user['id'], 'invite'))
        db.commit()
    membership = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (user['id'],)).fetchone()
    return jsonify({
        'user': dict(user),
        'membership': dict(membership) if membership else None
    })

@app.route('/api/user/info', methods=['GET'])
def user_info():
    uid = get_user_id()
    db = get_db()
    user = db.execute('SELECT * FROM users WHERE id=?', (uid,)).fetchone()
    membership = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    return jsonify({'user': dict(user), 'membership': dict(membership) if membership else None})

# ========== 会员 ==========
@app.route('/api/membership/status', methods=['GET'])
def membership_status():
    uid = get_user_id()
    db = get_db()
    m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    if not m:
        return jsonify({'status': 'none'})
    today = date.today().isoformat()
    if m['expire_date'] >= today:
        days_left = (date.fromisoformat(m['expire_date']) - date.today()).days
        return jsonify({'status': 'active', 'plan_type': m['plan_type'], 'expire_date': m['expire_date'], 'days_left': days_left})
    return jsonify({'status': 'expired', 'expire_date': m['expire_date']})

@app.route('/api/membership/redeem', methods=['POST'])
def redeem():
    data = request.json or {}
    code = data.get('code', '').strip()
    uid = get_user_id()
    db = get_db()
    row = db.execute('SELECT * FROM redeem_codes WHERE code=?', (code,)).fetchone()
    if not row or row['used']:
        return jsonify({'ok': False, 'msg': '兑换码无效或已使用'}), 400
    if row['owner_id'] == uid:
        return jsonify({'ok': False, 'msg': '不能使用自己的邀请码'}), 400
    m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    if m and m['plan_type'] not in ('trial', None):
        return jsonify({'ok': False, 'msg': '仅限新用户使用邀请码'}), 400
    expire = date.today() + timedelta(days=21)
    db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
               (uid, 'invite_redeem', date.today().isoformat(), expire.isoformat()))
    inviter_m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (row['owner_id'],)).fetchone()
    if inviter_m:
        new_expire = max(date.fromisoformat(inviter_m['expire_date']), date.today()) + timedelta(days=7)
        db.execute('UPDATE memberships SET expire_date=? WHERE id=?', (new_expire.isoformat(), inviter_m['id']))
    else:
        new_expire = date.today() + timedelta(days=7)
        db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
                   (row['owner_id'], 'invite_reward', date.today().isoformat(), new_expire.isoformat()))
    db.execute('UPDATE redeem_codes SET used=1, used_by=?, used_at=datetime("now") WHERE id=?', (uid, row['id']))
    db.execute('INSERT INTO invite_rewards (code_id, inviter_id, invitee_id) VALUES (?,?,?)',
               (row['id'], row['owner_id'], uid))
    db.commit()
    return jsonify({'ok': True, 'days': 21, 'inviter_reward': 7})

@app.route('/api/membership/subscribe', methods=['POST'])
def subscribe():
    uid = get_user_id()
    db = get_db()
    expire = date.today() + timedelta(days=30)
    db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date, auto_renew) VALUES (?,?,?,?,?)',
               (uid, 'monthly', date.today().isoformat(), expire.isoformat(), 1))
    db.commit()
    return jsonify({'ok': True, 'expire_date': expire.isoformat()})

@app.route('/api/membership/invite-codes', methods=['GET'])
def invite_codes():
    uid = get_user_id()
    db = get_db()
    codes = db.execute('SELECT * FROM redeem_codes WHERE owner_id=? AND source="invite" ORDER BY id', (uid,)).fetchall()
    result = []
    for c in codes:
        used_by_name = ''
        if c['used'] and c['used_by']:
            u = db.execute('SELECT nickname FROM users WHERE id=?', (c['used_by'],)).fetchone()
            used_by_name = u['nickname'] if u else '用户'
        reward = db.execute('SELECT * FROM invite_rewards WHERE code_id=? AND inviter_id=? AND reward_claimed=0', (c['id'], uid)).fetchone()
        result.append({
            'code': c['code'],
            'status': 'used' if c['used'] else 'unused',
            'used_by': used_by_name,
            'reward_claimed': not bool(reward) if c['used'] else False
        })
    return jsonify({'codes': result})

@app.route('/api/membership/claim-invite-reward', methods=['POST'])
def claim_invite_reward():
    data = request.json or {}
    code = data.get('code', '')
    uid = get_user_id()
    db = get_db()
    code_row = db.execute('SELECT * FROM redeem_codes WHERE code=? AND owner_id=?', (code, uid)).fetchone()
    if not code_row or not code_row['used']:
        return jsonify({'ok': False, 'msg': '该码未被使用'}), 400
    reward = db.execute('SELECT * FROM invite_rewards WHERE code_id=? AND inviter_id=? AND reward_claimed=0', (code_row['id'], uid)).fetchone()
    if not reward:
        return jsonify({'ok': False, 'msg': '已领取或无奖励'}), 400
    m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    if m:
        new_expire = max(date.fromisoformat(m['expire_date']), date.today()) + timedelta(days=7)
        db.execute('UPDATE memberships SET expire_date=? WHERE id=?', (new_expire.isoformat(), m['id']))
    db.execute('UPDATE invite_rewards SET reward_claimed=1 WHERE id=?', (reward['id'],))
    db.commit()
    return jsonify({'ok': True, 'days': 7})

# ========== 簿 ==========
@app.route('/api/book/list', methods=['GET'])
def book_list():
    uid = get_user_id()
    db = get_db()
    books = db.execute('SELECT * FROM books WHERE user_id=? ORDER BY id', (uid,)).fetchall()
    result = []
    for b in books:
        count = db.execute('SELECT COUNT(*) as c FROM records WHERE book_id=?', (b['id'],)).fetchone()['c']
        total = db.execute('SELECT COALESCE(SUM(amount),0) as s FROM records WHERE book_id=?', (b['id'],)).fetchone()['s']
        result.append({**dict(b), 'count': count, 'total': total})
    return jsonify({'books': result})

@app.route('/api/book/create', methods=['POST'])
def book_create():
    data = request.json or {}
    uid = get_user_id()
    db = get_db()
    db.execute('INSERT INTO books (user_id, title, event_type, event_date, location, direction) VALUES (?,?,?,?,?,?)',
               (uid, data.get('title',''), data.get('event_type','other'), data.get('event_date',''), data.get('location',''), data.get('direction','receive')))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/book/detail', methods=['GET'])
def book_detail():
    bid = request.args.get('id', 1, type=int)
    db = get_db()
    book = db.execute('SELECT * FROM books WHERE id=?', (bid,)).fetchone()
    if not book:
        return jsonify({'ok': False, 'msg': '簿不存在'}), 404
    records = db.execute('SELECT * FROM records WHERE book_id=? ORDER BY id', (bid,)).fetchall()
    return jsonify({'book': dict(book), 'records': [dict(r) for r in records]})

@app.route('/api/book/delete', methods=['DELETE'])
def book_delete():
    bid = request.args.get('id', type=int)
    db = get_db()
    db.execute('DELETE FROM records WHERE book_id=?', (bid,))
    db.execute('DELETE FROM books WHERE id=?', (bid,))
    db.commit()
    return jsonify({'ok': True})

# ========== 记录 ==========
@app.route('/api/record/create', methods=['POST'])
def record_create():
    data = request.json or {}
    db = get_db()
    db.execute('INSERT INTO records (book_id, name, amount, direction, remark, record_date) VALUES (?,?,?,?,?,?)',
               (data.get('book_id'), data.get('name',''), data.get('amount',0), data.get('direction','give'), data.get('remark',''), data.get('record_date','')))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/record/batch', methods=['POST'])
def record_batch():
    data = request.json or {}
    items = data.get('items', [])
    db = get_db()
    for item in items:
        db.execute('INSERT INTO records (book_id, name, amount, direction, remark, record_date) VALUES (?,?,?,?,?,?)',
                   (item.get('book_id'), item.get('name',''), item.get('amount',0), item.get('direction','give'), item.get('remark',''), item.get('record_date','')))
    db.commit()
    return jsonify({'ok': True, 'count': len(items)})

@app.route('/api/record/update', methods=['PUT'])
def record_update():
    data = request.json or {}
    rid = data.get('id')
    db = get_db()
    db.execute('UPDATE records SET name=?, amount=?, remark=? WHERE id=?',
               (data.get('name',''), data.get('amount',0), data.get('remark',''), rid))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/record/delete', methods=['DELETE'])
def record_delete():
    rid = request.args.get('id', type=int)
    db = get_db()
    db.execute('DELETE FROM records WHERE id=?', (rid,))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/record/search', methods=['GET'])
def record_search():
    name = request.args.get('name', '')
    uid = get_user_id()
    db = get_db()
    records = db.execute('''SELECT r.*, b.title as book_title FROM records r
                            JOIN books b ON r.book_id=b.id
                            WHERE b.user_id=? AND r.name LIKE ? ORDER BY r.record_date DESC''',
                         (uid, f'%{name}%')).fetchall()
    return jsonify({'records': [dict(r) for r in records]})

@app.route('/api/record/summary', methods=['GET'])
def record_summary():
    name = request.args.get('name', '')
    uid = get_user_id()
    db = get_db()
    rows = db.execute('''SELECT r.direction, SUM(r.amount) as total FROM records r
                         JOIN books b ON r.book_id=b.id
                         WHERE b.user_id=? AND r.name=? GROUP BY r.direction''',
                      (uid, name)).fetchall()
    receive_total = 0
    give_total = 0
    for row in rows:
        if row['direction'] == 'receive':
            receive_total = row['total']
        else:
            give_total = row['total']
    balance = receive_total - give_total
    return jsonify({'name': name, 'receive_total': receive_total, 'give_total': give_total, 'balance': balance})

# ========== 宴席/日历 ==========
@app.route('/api/event/upcoming', methods=['GET'])
def event_upcoming():
    uid = get_user_id()
    db = get_db()
    events = db.execute('SELECT * FROM events WHERE user_id=? AND event_date>=? ORDER BY event_date LIMIT 10',
                        (uid, date.today().isoformat())).fetchall()
    return jsonify({'events': [dict(e) for e in events]})

@app.route('/api/event/list', methods=['GET'])
def event_list():
    month = request.args.get('month', '')
    uid = get_user_id()
    db = get_db()
    if month:
        events = db.execute('SELECT * FROM events WHERE user_id=? AND strftime("%Y-%m",event_date)=? ORDER BY event_date',
                            (uid, month)).fetchall()
    else:
        events = db.execute('SELECT * FROM events WHERE user_id=? ORDER BY event_date', (uid,)).fetchall()
    return jsonify({'events': [dict(e) for e in events]})

@app.route('/api/event/create', methods=['POST'])
def event_create():
    data = request.json or {}
    uid = get_user_id()
    db = get_db()
    db.execute('INSERT INTO events (user_id, title, event_type, event_date, event_time, location, notes) VALUES (?,?,?,?,?,?,?)',
               (uid, data.get('title',''), data.get('event_type','other'), data.get('event_date',''), data.get('event_time',''), data.get('location',''), data.get('notes','')))
    db.commit()
    return jsonify({'ok': True})

@app.route('/api/event/delete', methods=['DELETE'])
def event_delete():
    eid = request.args.get('id', type=int)
    db = get_db()
    db.execute('DELETE FROM events WHERE id=?', (eid,))
    db.commit()
    return jsonify({'ok': True})

# ========== 礼金总览 ==========
@app.route('/api/overview', methods=['GET'])
def overview():
    uid = get_user_id()
    db = get_db()
    rows = db.execute('''SELECT r.name, r.direction, SUM(r.amount) as total FROM records r
                         JOIN books b ON r.book_id=b.id
                         WHERE b.user_id=? GROUP BY r.name, r.direction''', (uid,)).fetchall()
    people = {}
    for row in rows:
        name = row['name']
        if name not in people:
            people[name] = {'name': name, 'receive_total': 0, 'give_total': 0}
        if row['direction'] == 'receive':
            people[name]['receive_total'] += row['total']
        else:
            people[name]['give_total'] += row['total']
    result = list(people.values())
    for p in result:
        p['balance'] = p['receive_total'] - p['give_total']
    total_receive = sum(p['receive_total'] for p in result)
    total_give = sum(p['give_total'] for p in result)
    return jsonify({'people': result, 'total_receive': total_receive, 'total_give': total_give, 'net_balance': total_receive - total_give})

# ========== 邀请 ==========
@app.route('/api/invitation/create', methods=['POST'])
def invitation_create():
    data = request.json or {}
    uid = get_user_id()
    db = get_db()
    db.execute('INSERT INTO invitations (inviter_id, card_type, title, event_date, event_time, location, blessing) VALUES (?,?,?,?,?,?,?)',
               (uid, data.get('card_type','xi'), data.get('title',''), data.get('event_date',''), data.get('event_time',''), data.get('location',''), data.get('blessing','')))
    db.commit()
    inv = db.execute('SELECT * FROM invitations WHERE inviter_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    return jsonify({'ok': True, 'invitation': dict(inv)})

@app.route('/api/invitation/detail', methods=['GET'])
def invitation_detail():
    iid = request.args.get('id', type=int)
    db = get_db()
    inv = db.execute('SELECT * FROM invitations WHERE id=?', (iid,)).fetchone()
    return jsonify({'invitation': dict(inv) if inv else None})

@app.route('/api/invitation/accept', methods=['POST'])
def invitation_accept():
    data = request.json or {}
    iid = data.get('invitation_id')
    uid = get_user_id()
    db = get_db()
    inv = db.execute('SELECT * FROM invitations WHERE id=?', (iid,)).fetchone()
    if not inv:
        return jsonify({'ok': False, 'msg': '邀请不存在'}), 404
    db.execute('INSERT INTO events (user_id, title, event_type, event_date, event_time, location) VALUES (?,?,?,?,?,?)',
               (uid, inv['title'], 'other', inv['event_date'], inv['event_time'], inv['location']))
    db.execute('INSERT INTO invitation_receives (invitation_id, receiver_id, added_to_calendar) VALUES (?,?,1)', (iid, uid))
    db.commit()
    return jsonify({'ok': True})

if __name__ == '__main__':
    if not os.path.exists(DATABASE):
        from init_db import init_db
        init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)