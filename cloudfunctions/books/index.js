const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data, bookId } = event

  try {
    switch (action) {
      case 'list':
        return await listBooks(openid)
      case 'create':
        return await createBook(openid, data)
      case 'detail':
        return await getBookDetail(openid, bookId)
      case 'update':
        return await updateBook(openid, bookId, data)
      case 'delete':
        return await deleteBook(openid, bookId)
      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Books error:', err)
    return { code: -1, message: err.message }
  }
}

async function listBooks(openid) {
  const res = await db.collection('books')
    .where({ user_id: openid })
    .orderBy('updated_at', 'desc')
    .limit(100)
    .get()

  return { code: 0, data: res.data }
}

async function createBook(openid, data) {
  if (!data.name) {
    return { code: -1, message: 'Book name is required' }
  }

  const now = new Date().toISOString()
  const res = await db.collection('books').add({
    data: {
      user_id: openid,
      name: data.name,
      type: data.type || 'wedding',
      date: data.date || '',
      location: data.location || '',
      record_count: 0,
      receive_total: 0,
      give_total: 0,
      created_at: now,
      updated_at: now
    }
  })

  return { code: 0, data: { _id: res._id }, message: 'Book created' }
}

async function getBookDetail(openid, bookId) {
  const res = await db.collection('books').doc(bookId).get()

  if (res.data.user_id !== openid) {
    return { code: -1, message: 'Permission denied' }
  }

  const recordsRes = await db.collection('records')
    .where({ book_id: bookId, user_id: openid })
    .orderBy('date', 'desc')
    .get()

  return {
    code: 0,
    data: {
      book: res.data,
      records: recordsRes.data
    }
  }
}

async function updateBook(openid, bookId, data) {
  const bookRes = await db.collection('books').doc(bookId).get()
  if (bookRes.data.user_id !== openid) {
    return { code: -1, message: 'Permission denied' }
  }

  const updateData = { updated_at: new Date().toISOString() }
  if (data.name !== undefined) updateData.name = data.name
  if (data.type !== undefined) updateData.type = data.type
  if (data.date !== undefined) updateData.date = data.date
  if (data.location !== undefined) updateData.location = data.location

  await db.collection('books').doc(bookId).update({ data: updateData })

  return { code: 0, message: 'Book updated' }
}

async function deleteBook(openid, bookId) {
  console.error('[books] deleteBook start, bookId:', bookId, 'openid:', openid)
  console.error('[books] deleteBook type:', typeof bookId, 'empty:', !bookId)
  if (!bookId) {
    console.error('[books] deleteBook bookId is empty, returning error')
    return { code: -1, message: 'bookId is required' }
  }
  const bookRes = await db.collection('books').doc(bookId).get()
  console.error('[books] deleteBook bookRes:', JSON.stringify(bookRes))
  if (!bookRes.data) {
    console.error('[books] deleteBook book not found')
    return { code: -1, message: 'Book not found' }
  }
  if (bookRes.data.user_id !== openid) {
    console.error('[books] deleteBook permission denied')
    return { code: -1, message: 'Permission denied' }
  }

  const recordsRes = await db.collection('records')
    .where({ book_id: bookId, user_id: openid })
    .get()
  console.error('[books] deleteBook records to delete:', recordsRes.data.length)

  if (recordsRes.data.length > 0) {
    const deletePromises = recordsRes.data.map(r =>
      db.collection('records').doc(r._id).remove()
    )
    await Promise.all(deletePromises)
    console.error('[books] deleteBook records deleted')
  }

  const delRes = await db.collection('books').doc(bookId).remove()
  console.error('[books] deleteBook delRes:', JSON.stringify(delRes))

  return { code: 0, message: 'Book and records deleted' }
}