const cloud = require('wx-server-sdk')
cloud.init({ env: 'cloud1-d2gm0lqju44604403' })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  // 如果没有openid（云端测试），用测试id
  const userId = openid || 'test_user'

  try {
    // 先清空该用户的旧数据
    const oldBooks = await db.collection('books').where({ user_id: userId }).get()
    for (const b of oldBooks.data) { await db.collection('books').doc(b._id).remove() }
    const oldRecords = await db.collection('records').where({ user_id: userId }).get()
    for (const r of oldRecords.data) { await db.collection('records').doc(r._id).remove() }
    const oldEvents = await db.collection('events').where({ user_id: userId }).get()
    for (const e of oldEvents.data) { await db.collection('events').doc(e._id).remove() }
    const oldMembers = await db.collection('memberships').where({ user_id: userId }).get()
    for (const m of oldMembers.data) { await db.collection('memberships').doc(m._id).remove() }

    // 1. 创建用户
    const existUser = await db.collection('users').where({ openid }).get()
    if (existUser.data.length === 0) {
      await db.collection('users').add({ data: { openid, nickName: '测试用户', avatarUrl: '', phone: '', created_at: db.serverDate() } })
    }

    // 2. 创建3个簿
    const book1 = await db.collection('books').add({ data: { user_id: userId, name: '结婚簿', type: '囍', date: '2024-03-15', record_count: 8, receive_total: 4200, give_total: 0, created_at: db.serverDate() } })
    const book2 = await db.collection('books').add({ data: { user_id: userId, name: '搬迁簿', type: '庆', date: '2025-06-20', record_count: 4, receive_total: 1600, give_total: 0, created_at: db.serverDate() } })
    const book3 = await db.collection('books').add({ data: { user_id: userId, name: '随礼记录', type: '随礼', date: '', record_count: 3, receive_total: 0, give_total: 1000, created_at: db.serverDate() } })

    // 3. 结婚簿记录（8人收礼4200）
    const book1Records = [
      { name: '张三', direction: 'receive', amount: 500 },
      { name: '李婷', direction: 'receive', amount: 600 },
      { name: '王五', direction: 'receive', amount: 400 },
      { name: '赵六', direction: 'receive', amount: 800 },
      { name: '陈七', direction: 'receive', amount: 300 },
      { name: '周八', direction: 'receive', amount: 200 },
      { name: '孙九', direction: 'receive', amount: 900 },
      { name: '吴十', direction: 'receive', amount: 500 },
    ]
    for (const r of book1Records) {
      await db.collection('records').add({ data: { user_id: userId, book_id: book1._id, name: r.name, direction: r.direction, amount: r.amount, note: '', date: '2024-03-15', created_at: db.serverDate() } })
    }

    // 4. 搬迁簿记录（4人收礼1600）
    const book2Records = [
      { name: '李婷', direction: 'receive', amount: 400 },
      { name: '赵六', direction: 'receive', amount: 500 },
      { name: '王五', direction: 'receive', amount: 300 },
      { name: '张三', direction: 'receive', amount: 400 },
    ]
    for (const r of book2Records) {
      await db.collection('records').add({ data: { user_id: userId, book_id: book2._id, name: r.name, direction: r.direction, amount: r.amount, note: '', date: '2025-06-20', created_at: db.serverDate() } })
    }

    // 5. 随礼记录（3人随礼1000）
    const book3Records = [
      { name: '张三', direction: 'give', amount: 300 },
      { name: '赵六', direction: 'give', amount: 500 },
      { name: '李婷', direction: 'give', amount: 200 },
    ]
    for (const r of book3Records) {
      await db.collection('records').add({ data: { user_id: userId, book_id: book3._id, name: r.name, direction: r.direction, amount: r.amount, note: '', date: '2025-04-10', created_at: db.serverDate() } })
    }

    // 6. 宴席日程
    await db.collection('events').add({ data: { user_id: userId, name: '李四搬迁宴', event_type: '庆', event_date: '2026-06-15', location: '古城区', description: '', created_at: db.serverDate() } })
    await db.collection('events').add({ data: { user_id: userId, name: '王五满月酒', event_type: '庆', event_date: '2026-06-22', location: '玉龙县', description: '', created_at: db.serverDate() } })
    await db.collection('events').add({ data: { user_id: userId, name: '赵六婚礼', event_type: '囍', event_date: '2026-07-05', location: '束河古镇', description: '', created_at: db.serverDate() } })

    // 7. 会员（7天体验）
    const now = new Date()
    await db.collection('memberships').add({ data: { user_id: userId, start_date: db.serverDate(), end_date: new Date(now.getTime() + 7 * 86400000), source: 'trial', is_active: true } })

    return { success: true, userId, books: [book1._id, book2._id, book3._id] }
  } catch (err) {
    console.error(err)
    return { error: err.message }
  }
}