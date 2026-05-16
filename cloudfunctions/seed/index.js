const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // Clear old data (seeded with legacy user_id field)
    const oldBooks = await db.collection('books').where({ user_id: openid }).get()
    for (const b of oldBooks.data) { await db.collection('books').doc(b._id).remove() }

    const oldRecords = await db.collection('records').where({ user_id: openid }).get()
    for (const r of oldRecords.data) { await db.collection('records').doc(r._id).remove() }

    const oldEvents = await db.collection('events').where({ user_id: openid }).get()
    for (const e of oldEvents.data) { await db.collection('events').doc(e._id).remove() }

    const now = new Date().toISOString()

    // Create books
    const book1Res = await db.collection('books').add({
      data: {
        user_id: openid,
        name: '王芳和李明婚礼',
        type: 'wedding',
        date: '2024-03-15',
        location: '和业柏华小区',
        record_count: 7,
        receive_total: 281300,
        give_total: 0,
        created_at: now,
        updated_at: now
      }
    })

    const book2Res = await db.collection('books').add({
      data: {
        user_id: openid,
        name: '张伟乔迁宴',
        type: 'move',
        date: '2025-06-20',
        location: '祥和家园',
        record_count: 4,
        receive_total: 162000,
        give_total: 0,
        created_at: now,
        updated_at: now
      }
    })

    const book3Res = await db.collection('books').add({
      data: {
        user_id: openid,
        name: '随礼记录',
        type: 'give',
        date: '',
        location: '',
        record_count: 3,
        receive_total: 0,
        give_total: 100000,
        created_at: now,
        updated_at: now
      }
    })

    // Seed records for book1
    const book1Records = [
      { name: '张三', amount: 50000, note: '同事' },
      { name: '李四', amount: 30000, note: '邻居' },
      { name: '王五', amount: 100000, note: '亲戚' },
      { name: '赵六', amount: 20000, note: '' },
      { name: '孙七', amount: 60000, note: '朋友' },
      { name: '周八', amount: 80000, note: '同事' },
      { name: '吴九', amount: 50000, note: '' }
    ]
    for (const r of book1Records) {
      await db.collection('records').add({
        data: {
          user_id: openid,
          book_id: book1Res._id,
          name: r.name,
          direction: 'receive',
          amount: r.amount,
          note: r.note,
          event_id: '',
          date: '2024-03-15',
          created_at: now
        }
      })
    }

    // Seed records for book2
    const book2Records = [
      { name: '张三', amount: 30000, note: '' },
      { name: '李四', amount: 50000, note: '同事' },
      { name: '王五', amount: 20000, note: '' },
      { name: '钱十一', amount: 60000, note: '朋友' }
    ]
    for (const r of book2Records) {
      await db.collection('records').add({
        data: {
          user_id: openid,
          book_id: book2Res._id,
          name: r.name,
          direction: 'receive',
          amount: r.amount,
          note: r.note,
          event_id: '',
          date: '2025-06-20',
          created_at: now
        }
      })
    }

    // Seed records for book3 (give)
    const book3Records = [
      { name: '张三', amount: 20000, note: '升学' },
      { name: '钱十一', amount: 50000, note: '结婚' },
      { name: '孙七', amount: 30000, note: '搬迁' }
    ]
    for (const r of book3Records) {
      await db.collection('records').add({
        data: {
          user_id: openid,
          book_id: book3Res._id,
          name: r.name,
          direction: 'give',
          amount: r.amount,
          note: r.note,
          event_id: '',
          date: '2025-12-01',
          created_at: now
        }
      })
    }

    // Seed events
    await db.collection('events').add({
      data: {
        user_id: openid,
        name: '李四',
        event_type: 'move',
        event_date: '2026-06-15',
        event_time: '11:00',
        location: '古城区',
        description: '',
        created_at: now
      }
    })
    await db.collection('events').add({
      data: {
        user_id: openid,
        name: '王五',
        event_type: 'baby',
        event_date: '2026-06-22',
        event_time: '12:30',
        location: '玉龙县',
        description: '',
        created_at: now
      }
    })
    await db.collection('events').add({
      data: {
        user_id: openid,
        name: '赵六',
        event_type: 'wedding',
        event_date: '2026-07-05',
        event_time: '18:00',
        location: '束河古镇',
        description: '',
        created_at: now
      }
    })

    return { code: 0, message: 'Seed data re-inserted successfully' }
  } catch (err) {
    return { code: -1, message: err.message }
  }
}