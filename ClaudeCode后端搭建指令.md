# 查礼 — 后端搭建+前后端联调指令

项目目录：F:\lijinbu\
GitHub：https://github.com/lioshanghai2018-glitch/chali
当前状态：前端UI已完成（mock数据），需搭建后端并逐步替换为真实API

---

## 第一步：搭建后端（server/目录）

在 F:\lijinbu\ 下创建 server/ 目录：

```
F:\lijinbu\server\
├── app.py
├── config.py
├── init_db.py
├── requirements.txt
```

### requirements.txt
```
flask==3.0.0
```

### config.py
```python
import os
DATABASE = os.path.join(os.path.dirname(__file__), 'chali.db')
SECRET_KEY = 'chali-dev-secret-2026'
```

### init_db.py — 建表+种子数据
```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  openid TEXT UNIQUE NOT NULL,
  nickname TEXT DEFAULT '',
  avatar_url TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS memberships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  plan_type TEXT DEFAULT 'trial',
  start_date DATE NOT NULL,
  expire_date DATE NOT NULL,
  auto_renew INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  event_type TEXT DEFAULT 'wedding',
  event_date DATE,
  location TEXT DEFAULT '',
  direction TEXT DEFAULT 'receive',
  notes TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  amount REAL NOT NULL,
  direction TEXT DEFAULT 'give',
  remark TEXT DEFAULT '',
  record_date DATE,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (book_id) REFERENCES books(id)
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  event_type TEXT DEFAULT 'wedding',
  event_date DATE NOT NULL,
  event_time TEXT DEFAULT '',
  location TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  reminder INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  inviter_id INTEGER NOT NULL,
  event_id INTEGER,
  card_type TEXT DEFAULT 'xi',
  title TEXT NOT NULL,
  event_date DATE,
  event_time TEXT DEFAULT '',
  location TEXT DEFAULT '',
  blessing TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (inviter_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS invitation_receives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  invitation_id INTEGER NOT NULL,
  receiver_id INTEGER NOT NULL,
  added_to_calendar INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invitation_id) REFERENCES invitations(id),
  FOREIGN KEY (receiver_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS redeem_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,
  duration_days INTEGER NOT NULL,
  owner_id INTEGER NOT NULL,
  used INTEGER DEFAULT 0,
  used_by INTEGER,
  source TEXT DEFAULT 'invite',
  used_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS invite_rewards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code_id INTEGER NOT NULL,
  inviter_id INTEGER NOT NULL,
  invitee_id INTEGER NOT NULL,
  reward_claimed INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (code_id) REFERENCES redeem_codes(id),
  FOREIGN KEY (inviter_id) REFERENCES users(id),
  FOREIGN KEY (invitee_id) REFERENCES users(id)
);
```

种子数据：
- 测试用户 openid='test_user_001', nickname='测试用户'
- 会员 expire_date=今天+30天
- 3个簿（结婚簿/搬迁簿/随礼记录），对应mock.js的数据
- 15条records，对应mock.js的数据
- 3个events，对应mock.js的calendars
- 3个redeem_codes（owner_id=1, code='ABC12345'/'DEF67890'/'GHI11223', duration_days=21, 第2个used=1）

### app.py — API路由

```python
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

# 获取用户（通过header的X-User-Id，开发阶段简单处理）
def get_user_id():
    return int(request.headers.get('X-User-Id', 1))

# ========== 用户 ==========
@app.route('/api/user/login', methods=['POST'])
def login():
    """wx.login换取openid，新用户注册+7天会员，返回用户信息+会员状态"""
    data = request.json or {}
    code = data.get('code', '')
    # 开发阶段：用code模拟openid
    openid = 'wx_' + (code or 'default')
    db = get_db()
    user = db.execute('SELECT * FROM users WHERE openid=?', (openid,)).fetchone()
    if not user:
        db.execute('INSERT INTO users (openid) VALUES (?)', (openid,))
        db.commit()
        user = db.execute('SELECT * FROM users WHERE openid=?', (openid,)).fetchone()
        # 新用户7天体验
        expire = date.today() + timedelta(days=7)
        db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
                   (user['id'], 'trial', date.today().isoformat(), expire.isoformat()))
        # 生成3个邀请码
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
    """兑换码：校验→新人+21天→邀请人+7天→标记已使用"""
    data = request.json or {}
    code = data.get('code', '').strip()
    uid = get_user_id()
    db = get_db()
    row = db.execute('SELECT * FROM redeem_codes WHERE code=?', (code,)).fetchone()
    if not row or row['used']:
        return jsonify({'ok': False, 'msg': '兑换码无效或已使用'}), 400
    if row['owner_id'] == uid:
        return jsonify({'ok': False, 'msg': '不能使用自己的邀请码'}), 400
    # 检查是否新人（无会员或仅trial）
    m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (uid,)).fetchone()
    if m and m['plan_type'] not in ('trial', None):
        return jsonify({'ok': False, 'msg': '仅限新用户使用邀请码'}), 400
    # 兑换：新人+21天
    expire = date.today() + timedelta(days=21)
    db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
               (uid, 'invite_redeem', date.today().isoformat(), expire.isoformat()))
    # 邀请人+7天
    inviter_m = db.execute('SELECT * FROM memberships WHERE user_id=? ORDER BY id DESC LIMIT 1', (row['owner_id'],)).fetchone()
    if inviter_m:
        new_expire = max(date.fromisoformat(inviter_m['expire_date']), date.today()) + timedelta(days=7)
        db.execute('UPDATE memberships SET expire_date=? WHERE id=?', (new_expire.isoformat(), inviter_m['id']))
    else:
        new_expire = date.today() + timedelta(days=7)
        db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?,?,?,?)',
                   (row['owner_id'], 'invite_reward', date.today().isoformat(), new_expire.isoformat()))
    # 标记码已使用
    db.execute('UPDATE redeem_codes SET used=1, used_by=?, used_at=datetime("now") WHERE id=?', (uid, row['id']))
    # 记录邀请奖励
    db.execute('INSERT INTO invite_rewards (code_id, inviter_id, invitee_id) VALUES (?,?,?)',
               (row['id'], row['owner_id'], uid))
    db.commit()
    return jsonify({'ok': True, 'days': 21, 'inviter_reward': 7})

@app.route('/api/membership/subscribe', methods=['POST'])
def subscribe():
    """订阅会员（暂mock，后续接微信支付）"""
    uid = get_user_id()
    db = get_db()
    expire = date.today() + timedelta(days=30)
    db.execute('INSERT INTO memberships (user_id, plan_type, start_date, expire_date, auto_renew) VALUES (?,?,?,?,?)',
               (uid, 'monthly', date.today().isoformat(), expire.isoformat(), 1))
    db.commit()
    return jsonify({'ok': True, 'expire_date': expire.isoformat()})

@app.route('/api/membership/invite-codes', methods=['GET'])
def invite_codes():
    """返回该用户的3个邀请码及状态"""
    uid = get_user_id()
    db = get_db()
    codes = db.execute('SELECT * FROM redeem_codes WHERE owner_id=? AND source="invite" ORDER BY id', (uid,)).fetchall()
    result = []
    for c in codes:
        used_by_name = ''
        if c['used'] and c['used_by']:
            u = db.execute('SELECT nickname FROM users WHERE id=?', (c['used_by'],)).fetchone()
            used_by_name = u['nickname'] if u else '用户'
        # 检查邀请人奖励是否已领取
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
    """邀请人领取7天奖励"""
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
    # 延长7天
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
    """按姓名汇总：收礼/随礼/差额"""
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
    """跨簿按人汇总"""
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
    """被邀请人接受邀请→写入日历"""
    data = request.json or {}
    iid = data.get('invitation_id')
    uid = get_user_id()
    db = get_db()
    inv = db.execute('SELECT * FROM invitations WHERE id=?', (iid,)).fetchone()
    if not inv:
        return jsonify({'ok': False, 'msg': '邀请不存在'}), 404
    # 写入日历
    db.execute('INSERT INTO events (user_id, title, event_type, event_date, event_time, location) VALUES (?,?,?,?,?,?)',
               (uid, inv['title'], 'other', inv['event_date'], inv['event_time'], inv['location']))
    db.execute('INSERT INTO invitation_receives (invitation_id, receiver_id, added_to_calendar) VALUES (?,?,1)', (iid, uid))
    db.commit()
    return jsonify({'ok': True})

if __name__ == '__main__':
    # 自动初始化数据库
    if not os.path.exists(DATABASE):
        from init_db import init_db
        init_db()
    app.run(host='0.0.0.0', port=5000, debug=True)
```

---

## 第二步：创建 utils/api.js

```
const API_BASE = 'http://localhost:5000/api';
const USER_ID = 1; // 开发阶段固定，后续从login获取

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: API_BASE + url,
      method: method,
      data: data,
      header: {
        'content-type': 'application/json',
        'X-User-Id': wx.getStorageSync('userId') || USER_ID
      },
      success: res => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(res.data);
        }
      },
      fail: err => reject(err)
    });
  });
}

module.exports = {
  login: (code) => request('/user/login', 'POST', { code }),
  getUserInfo: () => request('/user/info', 'GET'),
  getMembershipStatus: () => request('/membership/status', 'GET'),
  redeem: (code) => request('/membership/redeem', 'POST', { code }),
  subscribe: () => request('/membership/subscribe', 'POST'),
  getInviteCodes: () => request('/membership/invite-codes', 'GET'),
  claimInviteReward: (code) => request('/membership/claim-invite-reward', 'POST', { code }),
  getBookList: () => request('/book/list', 'GET'),
  createBook: (data) => request('/book/create', 'POST', data),
  getBookDetail: (id) => request('/book/detail', 'GET', { id }),
  deleteBook: (id) => request('/book/delete', 'DELETE', { id }),
  createRecord: (data) => request('/record/create', 'POST', data),
  batchCreate: (items) => request('/record/batch', 'POST', { items }),
  updateRecord: (data) => request('/record/update', 'PUT', data),
  deleteRecord: (id) => request('/record/delete', 'DELETE', { id }),
  searchRecord: (name) => request('/record/search', 'GET', { name }),
  getSummary: (name) => request('/record/summary', 'GET', { name }),
  getUpcoming: () => request('/event/upcoming', 'GET'),
  getEventsByMonth: (month) => request('/event/list', 'GET', { month }),
  createEvent: (data) => request('/event/create', 'POST', data),
  deleteEvent: (id) => request('/event/delete', 'DELETE', { id }),
  getOverview: () => request('/overview', 'GET'),
  createInvitation: (data) => request('/invitation/create', 'POST', data),
  getInvitation: (id) => request('/invitation/detail', 'GET', { id }),
  acceptInvitation: (id) => request('/invitation/accept', 'POST', { invitation_id: id }),
};
```

---

## 第三步：逐页替换mock为真实API

### 3.1 欢迎页（pages/welcome/index.js）
- onLogin → 调api.login(res.code) → 存wx.setStorageSync('userId', res.user.id) + 存membership到storage → 跳首页
- 邀请码处理：如果url有invite_code参数，登录后弹窗问是否兑换 → 调api.redeem(code)

### 3.2 首页（pages/index/index/index.js）
- loadData → 删mock引用，改调api.getBookList() + api.getUpcoming()
- onShowBanquet → 调api.getSummary(name)获取人情往来
- goBookDetail → 改为 wx.navigateTo({ url: '/pages/book/detail/index?id=' + id })
- checkMembership → 调api.getMembershipStatus()，删storage判断

### 3.3 簿详情（pages/book/detail/index.js）
- onLoad → 读options.id（不是globalData），调api.getBookDetail(id)
- onSaveRecord → 调api.updateRecord()
- onDeleteCurrentRecord → 调api.deleteRecord(id)
- 删mock引用

### 3.4 礼金总览（pages/book/overview/index.js）
- onLoad → 调api.getOverview()获取people/total_receive/total_give
- 删本地direction计算逻辑

### 3.5 搜索结果（pages/search/result/index.js）
- onLoad读options.name，调api.searchRecord(name) + api.getSummary(name)

### 3.6 随礼记一笔（pages/record/gift/index.js）
- onSubmit → 调api.createRecord({book_id, name, amount, direction, record_date})
- 需要簿选择：调api.getBookList()获取簿列表

### 3.7 日历（pages/calendar/index/index.js）
- processBanquets → 调api.getUpcoming()或api.getEventsByMonth()
- onDayTap → 用API返回的数据
- 删mock引用

### 3.8 我的（pages/user/index/index.js）
- onLoad → 调api.getUserInfo()获取会员状态

### 3.9 会员中心（pages/user/membership/index.js）
- onRedeem → 调api.redeem(code)
- onSubscribe → 调api.subscribe()

### 3.10 邀请页（pages/user/invite/index.js）
- loadInviteCodes → 调api.getInviteCodes()
- onClaimReward → 调api.claimInviteReward(code)
- onShare → 改为定义onShareAppMessage()生命周期方法

### 3.11 办事通知（pages/invite/create/index.js）
- onPreview后 → 调api.createInvitation()保存
- onShare → 改为定义onShareAppMessage()

### 3.12 兑换页（pages/welcome/redeem/index.js）
- 兑换逻辑 → 调api.redeem(code)

### 3.13 其他页面
- 手动录礼、拍照、语音、OCR：后续迭代对接，当前保持mock
- 隐私锁、密码锁：保持storage方式不变

---

## 第四步：启动联调

1. 终端执行：cd F:\lijinbu\server && pip install flask && python init_db.py && python app.py
2. 微信开发者工具关闭域名校验（详情→本地设置→勾选不校验）
3. 逐页测试API是否正常返回
4. 全部跑通后push到GitHub

---

## 注意事项

- direction字段统一为 'receive'/'give'，前端所有页面统一
- 所有页面跳转传参统一用URL参数（?id=xxx?name=xxx），不再用globalData
- 分享功能统一用onShareAppMessage()生命周期，不是wx.shareAppMessage()
- host='0.0.0.0' 方便后续Railway部署
- 开发阶段X-User-Id固定1，上线后改为openid鉴权
