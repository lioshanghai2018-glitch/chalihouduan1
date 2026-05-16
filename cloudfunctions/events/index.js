const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data, eventId } = event

  try {
    switch (action) {
      case 'list':
        return await listEvents(openid, data && data.month)
      case 'create':
        return await createEvent(openid, data)
      case 'detail':
        return await getEventDetail(openid, eventId)
      case 'update':
        return await updateEvent(openid, eventId, data)
      case 'delete':
        return await deleteEvent(openid, eventId)
      case 'byMonth':
        return await getEventsByMonth(openid, data)
      case 'upcoming':
        return await getUpcoming(openid)
      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Events error:', err)
    return { code: -1, message: err.message }
  }
}

async function listEvents(openid, month) {
  let query = { user_id: openid }
  if (month) {
    query.event_date = _.gte(`${month}-01`).and(_.lte(`${month}-31`))
  }

  const res = await db.collection('events')
    .where(query)
    .orderBy('event_date', 'asc')
    .get()

  return { code: 0, data: res.data }
}

async function createEvent(openid, data) {
  if (!data.name || !data.event_date) {
    return { code: -1, message: 'Name and event_date are required' }
  }

  const now = new Date().toISOString()
  const res = await db.collection('events').add({
    data: {
      user_id: openid,
      name: data.name,
      event_type: data.event_type || 'other',
      event_date: data.event_date,
      event_time: data.event_time || '',
      location: data.location || '',
      description: data.description || '',
      created_at: now
    }
  })

  return { code: 0, data: { _id: res._id }, message: 'Event created' }
}

async function getEventDetail(openid, eventId) {
  if (!eventId) return { code: -1, message: 'eventId is required' }
  const res = await db.collection('events').doc(eventId).get()
  if (!res.data) return { code: -1, message: 'Event not found' }
  if (res.data.user_id !== openid) return { code: -1, message: 'Permission denied' }
  return { code: 0, data: res.data }
}

async function updateEvent(openid, eventId, data) {
  if (!eventId) return { code: -1, message: 'eventId is required' }
  const eventRes = await db.collection('events').doc(eventId).get()
  if (!eventRes.data) return { code: -1, message: 'Event not found' }
  if (eventRes.data.user_id !== openid) return { code: -1, message: 'Permission denied' }

  const updateData = {}
  if (data.name !== undefined) updateData.name = data.name
  if (data.event_type !== undefined) updateData.event_type = data.event_type
  if (data.event_date !== undefined) updateData.event_date = data.event_date
  if (data.event_time !== undefined) updateData.event_time = data.event_time
  if (data.location !== undefined) updateData.location = data.location
  if (data.description !== undefined) updateData.description = data.description

  await db.collection('events').doc(eventId).update({ data: updateData })

  return { code: 0, message: 'Event updated' }
}

async function deleteEvent(openid, eventId) {
  if (!eventId) return { code: -1, message: 'eventId is required' }
  const eventRes = await db.collection('events').doc(eventId).get()
  if (!eventRes.data) return { code: -1, message: 'Event not found' }
  if (eventRes.data.user_id !== openid) return { code: -1, message: 'Permission denied' }

  await db.collection('events').doc(eventId).remove()

  return { code: 0, message: 'Event deleted' }
}

async function getUpcoming(openid) {
  const now = new Date()
  const today = now.toISOString().split('T')[0]

  const res = await db.collection('events')
    .where({
      user_id: openid,
      event_date: _.gte(today)
    })
    .orderBy('event_date', 'asc')
    .limit(20)
    .get()

  return { code: 0, data: res.data }
}

async function getEventsByMonth(openid, data) {
  if (!data || typeof data.year === 'undefined' || typeof data.month === 'undefined') {
    return { code: -1, message: 'year and month are required' }
  }
  const { year, month } = data
  const startDate = `${year}-${String(month).padStart(2, '0')}-01`
  const endDate = month === 12
    ? `${year + 1}-01-01`
    : `${year}-${String(month + 1).padStart(2, '0')}-01`

  const res = await db.collection('events')
    .where({
      user_id: openid,
      event_date: _.gte(startDate).and(_.lt(endDate))
    })
    .orderBy('event_date', 'asc')
    .get()

  return { code: 0, data: res.data }
}