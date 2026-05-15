const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    const { data } = await db.collection('users').where({ _openid: openid }).get()

    if (data.length === 0) {
      await db.collection('users').add({
        data: { _openid: openid, nickName: '', avatarUrl: '', phone: '', created_at: db.serverDate() }
      })
      const now = new Date()
      await db.collection('memberships').add({
        data: { _openid: openid, start_date: db.serverDate(), end_date: new Date(now.getTime() + 7 * 86400000), source: 'trial', is_active: true }
      })
    }

    return { success: true, openid, message: 'login ok' }
  } catch (err) {
    console.error(err)
    return { success: false, error: err.message }
  }
}