const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  console.error('[records] event:', JSON.stringify(event))
  const { action, data, bookId, recordId, name } = event

  try {
    switch (action) {
      case 'list':
        return await listRecords(openid, data && data.bookId)
      case 'add':
        return await addRecord(openid, data)
      case 'update':
        return await updateRecord(openid, data && data.recordId, data)
      case 'delete':
        return await deleteRecord(openid, recordId)
      case 'byPerson':
        const personName = name || (data && data.name)
        console.error('[records] byPerson data:', JSON.stringify(data), 'personName:', personName)
        return await getRecordsByPerson(openid, personName)
      case 'overview':
        return await getOverview(openid)
      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Records error:', err)
    return { code: -1, message: err.message }
  }
}

async function listRecords(openid, bookId) {
  let query = { user_id: openid }
  if (bookId) {
    query.book_id = bookId
  }

  const res = await db.collection('records')
    .where(query)
    .orderBy('date', 'desc')
    .limit(1000)
    .get()

  return { code: 0, data: res.data }
}

async function addRecord(openid, data) {
  if (!data.name || !data.direction || !data.amount) {
    return { code: -1, message: 'Missing required fields (name, direction, amount)' }
  }

  if (!['receive', 'give'].includes(data.direction)) {
    return { code: -1, message: 'direction must be "receive" or "give"' }
  }

  if (data.amount <= 0) {
    return { code: -1, message: 'Amount must be positive' }
  }

  const now = new Date().toISOString()

  const res = await db.collection('records').add({
    data: {
      user_id: openid,
      book_id: data.book_id || '',
      name: data.name,
      direction: data.direction,
      amount: data.amount,
      note: data.note || '',
      date: data.date || now.split('T')[0],
      created_at: now
    }
  })

  if (data.book_id) {
    await updateBookStats(data.book_id, openid)
  }

  return { code: 0, data: { _id: res._id }, message: 'Record added' }
}

async function updateRecord(openid, recordId, data) {
  if (!recordId) return { code: -1, message: 'recordId is required' }
  const recordRes = await db.collection('records').doc(recordId).get()
  if (!recordRes.data) return { code: -1, message: 'Record not found' }
  if (recordRes.data.user_id !== openid) return { code: -1, message: 'Permission denied' }

  const updateData = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.direction !== undefined) updateData.direction = data.direction
  if (data.amount !== undefined) updateData.amount = data.amount
  if (data.note !== undefined) updateData.note = data.note
  if (data.date !== undefined) updateData.date = data.date

  await db.collection('records').doc(recordId).update({ data: updateData })

  if (recordRes.data.book_id) await updateBookStats(recordRes.data.book_id, openid)

  return { code: 0, message: 'Record updated' }
}

async function deleteRecord(openid, recordId) {
  console.error('[records] deleteRecord START recordId:', recordId)
  console.error('[records] deleteRecord openid:', openid)
  if (!recordId) {
    console.error('[records] deleteRecord: recordId is falsy, returning error')
    return { code: -1, message: 'recordId is required' }
  }

  let recordRes;
  try {
    recordRes = await db.collection('records').doc(recordId).get()
    console.error('[records] deleteRecord recordRes:', JSON.stringify(recordRes))
  } catch (err) {
    console.error('[records] deleteRecord db error:', err.message)
    return { code: -1, message: 'Database error: ' + err.message }
  }

  if (!recordRes.data) {
    console.error('[records] deleteRecord: record not found')
    return { code: -1, message: 'Record not found' }
  }
  if (recordRes.data.user_id !== openid) {
    console.error('[records] deleteRecord: permission denied')
    return { code: -1, message: 'Permission denied' }
  }

  const theBookId = recordRes.data.book_id
  console.error('[records] deleteRecord theBookId:', theBookId)

  try {
    const delRes = await db.collection('records').doc(recordId).remove()
    console.error('[records] deleteRecord delRes:', JSON.stringify(delRes))
  } catch (err) {
    console.error('[records] deleteRecord remove error:', err.message)
    return { code: -1, message: 'Remove error: ' + err.message }
  }

  if (theBookId) {
    console.error('[records] deleteRecord will update book stats for:', theBookId)
    await updateBookStats(theBookId, openid)
  } else {
    console.error('[records] deleteRecord: no bookId, skipping updateBookStats')
  }

  return { code: 0, message: 'Record deleted' }
}

async function getRecordsByPerson(openid, name) {
  if (!name) {
    return { code: -1, message: 'Name is required' }
  }

  const res = await db.collection('records')
    .where({ user_id: openid, name: name })
    .orderBy('date', 'desc')
    .limit(500)
    .get()

  let receiveTotal = 0
  let giveTotal = 0
  let receiveCount = 0
  let giveCount = 0

  res.data.forEach(r => {
    if (r.direction === 'receive') {
      receiveTotal += r.amount
      receiveCount++
    } else {
      giveTotal += r.amount
      giveCount++
    }
  })

  return {
    code: 0,
    data: {
      name,
      records: res.data,
      receiveTotal,
      giveTotal,
      receiveCount,
      giveCount,
      balance: receiveTotal - giveTotal
    }
  }
}

async function getOverview(openid) {
  const res = await db.collection('records')
    .where({ user_id: openid })
    .limit(5000)
    .get()

  const personMap = {}
  let totalReceive = 0
  let totalGive = 0
  let totalReceiveCount = 0
  let totalGiveCount = 0

  res.data.forEach(r => {
    if (!personMap[r.name]) {
      personMap[r.name] = {
        name: r.name,
        receiveAmount: 0,
        giveAmount: 0,
        receiveCount: 0,
        giveCount: 0,
        lastDate: r.date
      }
    }

    if (r.direction === 'receive') {
      personMap[r.name].receiveAmount += r.amount
      personMap[r.name].receiveCount++
      totalReceive += r.amount
      totalReceiveCount++
    } else {
      personMap[r.name].giveAmount += r.amount
      personMap[r.name].giveCount++
      totalGive += r.amount
      totalGiveCount++
    }

    if (r.date > personMap[r.name].lastDate) {
      personMap[r.name].lastDate = r.date
    }
  })

  const personList = Object.values(personMap).map(p => ({
    ...p,
    balance: p.receiveAmount - p.giveAmount
  })).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))

  return {
    code: 0,
    data: {
      totalReceive,
      totalGive,
      totalReceiveCount,
      totalGiveCount,
      totalBalance: totalReceive - totalGive,
      personList
    }
  }
}

async function updateBookStats(bookId, openid) {
  console.error('[records] updateBookStats bookId:', bookId, 'openid:', openid)
  const recordsRes = await db.collection('records')
    .where({ book_id: bookId, user_id: openid })
    .get()
  console.error('[records] updateBookStats records count:', recordsRes.data.length)

  let receiveTotal = 0
  let giveTotal = 0

  recordsRes.data.forEach(r => {
    if (r.direction === 'receive') {
      receiveTotal += r.amount
    } else {
      giveTotal += r.amount
    }
  })

  const updateRes = await db.collection('books').doc(bookId).update({
    data: {
      record_count: recordsRes.data.length,
      receive_total: receiveTotal,
      give_total: giveTotal,
      updated_at: new Date().toISOString()
    }
  })
  console.error('[records] updateBookStats updateRes:', JSON.stringify(updateRes))
}