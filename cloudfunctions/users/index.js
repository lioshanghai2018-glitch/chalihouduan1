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
      case 'info': {
        const users = await db.collection('users')
          .where({ user_id: openid })
          .limit(1)
          .get()
        let membership = null
        const memberships = await db.collection('memberships')
          .where({ user_id: openid })
          .orderBy('end_date', 'desc')
          .limit(1)
          .get()
        if (memberships.data.length > 0) {
          const m = memberships.data[0]
          const now = new Date()
          const endDate = new Date(m.end_date)
          if (endDate >= now) {
            membership = {
              plan_type: m.source || 'vip',
              expire_date: m.end_date,
              days_left: Math.ceil((endDate - now) / (24 * 60 * 60 * 1000)),
              status: 'active'
            }
          } else {
            membership = { status: 'expired', expire_date: m.end_date, days_left: 0 }
          }
        }
        if (users.data.length > 0) {
          return { code: 0, success: true, user: users.data[0], membership }
        }
        return { code: -1, message: 'User not found' }
      }

      case 'update': {
        await db.collection('users').where({ user_id: openid }).update({
          data: {
            nickName: data.nickName || '',
            avatarUrl: data.avatarUrl || '',
            phone: data.phone || ''
          }
        })
        return { code: 0, success: true, message: 'Updated' }
      }

      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Users error:', err)
    return { code: -1, message: err.message }
  }
}