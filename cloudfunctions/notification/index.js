const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, ...data } = event

  try {
    switch (action) {
      case 'create': {
        const now = new Date().toISOString()
        const res = await db.collection('notifications').add({
          data: {
            user_id: openid,
            title: data.title,
            event_type: data.event_type || 'other',
            event_date: data.event_date || '',
            event_time: data.event_time || '',
            location: data.location || '',
            description: data.description || '',
            share_img: data.share_img || '',
            created_at: now
          }
        })
        return { code: 0, success: true, id: res._id, message: 'Created' }
      }

      case 'list': {
        const notifications = await db.collection('notifications')
          .where({ user_id: openid })
          .orderBy('created_at', 'desc')
          .get()
        return { code: 0, success: true, data: notifications.data }
      }

      case 'detail': {
        const notification = await db.collection('notifications').doc(data.id).get()
        if (!notification.data || notification.data.user_id !== openid) {
          return { code: -1, message: 'Not found' }
        }
        return { code: 0, success: true, data: notification.data }
      }

      case 'detail': {
        const notification = await db.collection('notifications').doc(data.id).get()
        if (!notification.data || notification.data.user_id !== openid) {
          return { code: -1, message: 'Not found' }
        }
        return { code: 0, success: true, data: notification.data }
      }

      case 'accept': {
        const notification = await db.collection('notifications').doc(data.id).get()
        if (!notification.data) {
          return { code: -1, message: '邀请不存在' }
        }
        const now = new Date().toISOString()
        await db.collection('events').add({
          data: {
            user_id: openid,
            name: notification.data.title,
            event_type: notification.data.event_type || 'other',
            event_date: notification.data.event_date,
            event_time: notification.data.event_time || '',
            location: notification.data.location || '',
            description: notification.data.description || '',
            created_at: now
          }
        })
        return { code: 0, success: true, message: '已添加到日历' }
      }

      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Notification error:', err)
    return { code: -1, message: err.message }
  }
}