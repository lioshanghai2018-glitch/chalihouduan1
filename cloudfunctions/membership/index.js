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
      case 'check': {
        const memberships = await db.collection('memberships')
          .where({ user_id: openid })
          .orderBy('end_date', 'desc')
          .get()
        const activeList = memberships.data.filter(m => m.is_active)
        if (activeList.length === 0) {
          return { code: 0, status: 'none', days_left: 0 }
        }
        // Find the latest active membership
        let latest = activeList[0]
        activeList.forEach(m => {
          if (m.end_date > latest.end_date) latest = m
        })
        const now = new Date()
        const endDate = new Date(latest.end_date)
        if (endDate < now) {
          await db.collection('memberships').doc(latest._id).update({ data: { is_active: false } })
          return { code: 0, status: 'expired', days_left: 0 }
        }
        const daysLeft = Math.ceil((endDate - now) / (24 * 60 * 60 * 1000))
        return {
          code: 0,
          status: 'active',
          source: latest.source,
          days_left: daysLeft,
          end_date: latest.end_date
        }
      }

      case 'subscribe': {
        const now = new Date()
        const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
        // Deactivate all existing memberships
        await db.collection('memberships').where({ user_id: openid }).update({ data: { is_active: false } })
        // Create new membership
        await db.collection('memberships').add({
          data: {
            user_id: openid,
            start_date: now.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            source: 'purchase',
            is_active: true,
            created_at: now.toISOString(),
            updated_at: now.toISOString()
          }
        })
        return { code: 0, message: 'Subscription successful' }
      }

      case 'redeem': {
        const codes = await db.collection('invite_codes')
          .where({ code: data.code, status: 'available' })
          .limit(1)
          .get()
        if (codes.data.length === 0) {
          return { code: -1, message: '邀请码无效' }
        }
        const codeRecord = codes.data[0]
        await db.collection('invite_codes').doc(codeRecord._id).update({
          data: {
            status: 'used',
            used_by: openid,
            used_at: new Date().toISOString()
          }
        })
        const now = new Date()
        const endDate = new Date(now.getTime() + (codeRecord.days || 30) * 24 * 60 * 60 * 1000)
        // Deactivate existing memberships
        await db.collection('memberships').where({ user_id: openid }).update({ data: { is_active: false } })
        // Create new membership
        await db.collection('memberships').add({
          data: {
            user_id: openid,
            start_date: now.toISOString().split('T')[0],
            end_date: endDate.toISOString().split('T')[0],
            source: 'redeem',
            is_active: true,
            created_at: now.toISOString(),
            updated_at: now.toISOString()
          }
        })
        // Reward inviter if exists
        if (codeRecord._openid) {
          const inviterMemberships = await db.collection('memberships')
            .where({ _openid: codeRecord._openid, is_active: true })
            .limit(1)
            .get()
          if (inviterMemberships.data.length > 0) {
            const inviterEnd = new Date(inviterMemberships.data[0].end_date)
            const newEndDate = inviterEnd > now
              ? new Date(inviterEnd.getTime() + 7 * 24 * 60 * 60 * 1000)
              : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
            await db.collection('memberships').doc(inviterMemberships.data[0]._id).update({
              data: { end_date: newEndDate.toISOString().split('T')[0], updated_at: now.toISOString() }
            })
          }
        }
        return { code: 0, message: '兑换成功' }
      }

      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Membership error:', err)
    return { code: -1, message: err.message }
  }
}