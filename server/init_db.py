import sqlite3, os, random, string
from datetime import date, timedelta
from config import DATABASE

def init_db():
    db = sqlite3.connect(DATABASE)
    db.execute("PRAGMA encoding = 'UTF-8'")

    db.execute('''CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      openid TEXT UNIQUE NOT NULL,
      nickname TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP)''')

    db.execute('''CREATE TABLE IF NOT EXISTS memberships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_type TEXT DEFAULT 'trial',
      start_date DATE NOT NULL,
      expire_date DATE NOT NULL,
      auto_renew INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      event_type TEXT DEFAULT 'wedding',
      event_date DATE,
      location TEXT DEFAULT '',
      direction TEXT DEFAULT 'receive',
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      amount REAL NOT NULL,
      direction TEXT DEFAULT 'give',
      remark TEXT DEFAULT '',
      record_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (book_id) REFERENCES books(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS events (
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
      FOREIGN KEY (user_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS invitations (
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
      FOREIGN KEY (inviter_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS invitation_receives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invitation_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      added_to_calendar INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (invitation_id) REFERENCES invitations(id),
      FOREIGN KEY (receiver_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS redeem_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      duration_days INTEGER NOT NULL,
      owner_id INTEGER NOT NULL,
      used INTEGER DEFAULT 0,
      used_by INTEGER,
      source TEXT DEFAULT 'invite',
      used_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES users(id))''')

    db.execute('''CREATE TABLE IF NOT EXISTS invite_rewards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code_id INTEGER NOT NULL,
      inviter_id INTEGER NOT NULL,
      invitee_id INTEGER NOT NULL,
      reward_claimed INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (code_id) REFERENCES redeem_codes(id),
      FOREIGN KEY (inviter_id) REFERENCES users(id),
      FOREIGN KEY (invitee_id) REFERENCES users(id))''')

    # 种子数据
    # 测试用户
    db.execute("INSERT OR IGNORE INTO users (openid, nickname) VALUES (?, ?)", ('test_user_001', '测试用户'))

    # 会员（test_user_001的id=1，expire=今天+30天）
    today = date.today()
    expire = today + timedelta(days=30)
    db.execute("INSERT OR IGNORE INTO memberships (user_id, plan_type, start_date, expire_date) VALUES (?, ?, ?, ?)",
               (1, 'monthly', today.isoformat(), expire.isoformat()))

    # 3个簿
    db.execute("INSERT OR IGNORE INTO books (id, user_id, title, event_type, event_date, location, direction) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (1, 1, '王芳和李明婚礼', 'wedding', '2026-05-20', '北京国际饭店', 'receive'))
    db.execute("INSERT OR IGNORE INTO books (id, user_id, title, event_type, event_date, location, direction) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (2, 1, '张伟乔迁宴', 'housewarming', '2026-04-15', '上海家中', 'receive'))
    db.execute("INSERT OR IGNORE INTO books (id, user_id, title, event_type, event_date, location, direction) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (3, 1, '随礼记录', 'other', '', '', 'give'))

    # 15条records（对应mock.js）
    records = [
        (1, '李婷', 500, 'receive', '同事', '2026-03-15'),
        (1, '王强', 800, 'receive', '大学同学', '2026-03-18'),
        (1, '张芳', 1000, 'receive', '高中好友', '2026-03-20'),
        (1, '刘洋', 200, 'give', '同事', '2026-03-22'),
        (1, '陈明', 300, 'give', '邻居', '2026-04-01'),
        (2, '孙丽', 800, 'receive', '闺蜜', '2026-04-15'),
        (2, '周杰', 500, 'receive', '表哥', '2026-04-16'),
        (2, '吴静', 300, 'give', '同事', '2026-04-17'),
        (3, '黄磊', 200, 'give', '朋友', '2026-04-20'),
        (3, '赵敏', 500, 'give', '大学同学', '2026-04-25'),
        (3, '周涛', 300, 'give', '同事', '2026-06-01'),
        (3, '王秀英', 200, 'give', '邻居', '2026-06-05'),
        (3, '李建国', 500, 'receive', '领导', '2026-06-08'),
        (3, '张红', 300, 'receive', '师姐', '2026-06-10'),
        (3, '刘德明', 200, 'receive', '老同学', '2026-06-12'),
    ]
    for r in records:
        db.execute("INSERT OR IGNORE INTO records (id, book_id, name, amount, direction, remark, record_date) VALUES (NULL, ?, ?, ?, ?, ?, ?)", r)

    # 3个events（对应mock.js的calendars）
    db.execute("INSERT OR IGNORE INTO events (id, user_id, title, event_type, event_date, event_time, location) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (1, 1, '李四搬迁宴', 'move', '2026-06-15', '11:00', '古城区'))
    db.execute("INSERT OR IGNORE INTO events (id, user_id, title, event_type, event_date, event_time, location) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (2, 1, '王五满月酒', 'baby', '2026-06-22', '12:30', '玉龙县'))
    db.execute("INSERT OR IGNORE INTO events (id, user_id, title, event_type, event_date, event_time, location) VALUES (?, ?, ?, ?, ?, ?, ?)",
               (3, 1, '赵六婚礼', 'wedding', '2026-07-05', '18:00', '束河古镇'))

    # 3个redeem_codes（owner_id=1）
    db.execute("INSERT OR IGNORE INTO redeem_codes (code, duration_days, owner_id, source, used) VALUES (?, ?, ?, ?, ?)", ('ABC12345', 21, 1, 'invite', 0))
    db.execute("INSERT OR IGNORE INTO redeem_codes (code, duration_days, owner_id, source, used) VALUES (?, ?, ?, ?, ?)", ('DEF67890', 21, 1, 'invite', 1))
    db.execute("INSERT OR IGNORE INTO redeem_codes (code, duration_days, owner_id, source, used) VALUES (?, ?, ?, ?, ?)", ('GHI11223', 21, 1, 'invite', 0))

    db.commit()
    db.close()
    print('数据库初始化完成')

if __name__ == '__main__':
    init_db()