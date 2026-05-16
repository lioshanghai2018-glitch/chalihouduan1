const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // Check if user exists - try both _openid (new) and openid (legacy)
    let userRes = await db.collection('users').where({ _openid: openid }).get()
    let isLegacy = false

    if (userRes.data.length === 0) {
      // Try legacy openid field
      userRes = await db.collection('users').where({ openid: openid }).get()
      isLegacy = true
    }

    if (userRes.data.length > 0) {
      const user = userRes.data[0]
      // If legacy user, update with _openid for future queries
      if (isLegacy && user._id) {
        await db.collection('users').doc(user._id).update({
          data: { _openid: openid }
        })
      }
      return {
        code: 0,
        openid,
        userId: user._id || user.user_id,
        isNew: false,
        nickName: user.nickName || '',
        avatarUrl: user.avatarUrl || ''
      }
    }

    // New user - create record
    const now = new Date().toISOString()
    const addUserRes = await db.collection('users').add({
      data: {
        user_id: openid,
        openid: openid,
        nickName: event.nickName || '',
        avatarUrl: event.avatarUrl || '',
        phone: '',
        created_at: now
      }
    })

    // Auto 7-day trial membership
    const startDate = new Date()
    const endDate = new Date()
    endDate.setDate(endDate.getDate() + 7)

    await db.collection('memberships').add({
      data: {
        user_id: openid,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        source: 'trial',
        is_active: true,
        order_id: '',
        created_at: now,
        updated_at: now
      }
    })

    return {
      code: 0,
      openid,
      userId: addUserRes._id,
      isNew: true,
      nickName: event.nickName || '',
      avatarUrl: event.avatarUrl || '',
      trialEndDate: endDate.toISOString().split('T')[0]
    }
  } catch (err) {
    console.error('Login error:', err)
    return { code: -1, message: 'Login failed: ' + err.message }
  }
}