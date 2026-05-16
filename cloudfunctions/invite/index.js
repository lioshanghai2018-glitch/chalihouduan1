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
      case 'list': {
        const codes = await db.collection('invite_codes')
          .where({ user_id: openid })
          .orderBy('created_at', 'desc')
          .get()
        return { code: 0, success: true, codes: codes.data }
      }

      case 'generate': {
        const codes = []
        const now = new Date().toISOString()
        for (let i = 0; i < 3; i++) {
          const code = generateCode()
          const res = await db.collection('invite_codes').add({
            data: {
              user_id: openid,
              code,
              status: 'available',
              used_by: '',
              used_at: null,
              days: 30,
              created_at: now
            }
          })
          codes.push(code)
        }
        return { code: 0, success: true, codes, message: '生成成功' }
      }

      case 'redeem': {
        const codeRecord = await db.collection('invite_codes')
          .where({ code: data.code, user_id: openid })
          .limit(1)
          .get()
        if (codeRecord.data.length === 0) {
          return { code: -1, message: '邀请码不存在' }
        }
        const code = codeRecord.data[0]
        if (!code.used_by) {
          return { code: -1, message: '该邀请码未被使用' }
        }
        const rewards = await db.collection('invite_rewards')
          .where({ inviter_id: openid, code_id: code._id, reward_claimed: false })
          .limit(1)
          .get()
        if (rewards.data.length === 0) {
          return { code: -1, message: '已领取或无奖励' }
        }
        const now = new Date()
        const memberships = await db.collection('memberships')
          .where({ user_id: openid, is_active: true })
          .limit(1)
          .get()
        if (memberships.data.length > 0) {
          const m = memberships.data[0]
          const endDate = new Date(m.end_date)
          const newEndDate = endDate > now
            ? new Date(endDate.getTime() + 7 * 24 * 60 * 60 * 1000)
            : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          await db.collection('memberships').doc(m._id).update({
            data: { end_date: newEndDate.toISOString().split('T')[0] }
          })
        } else {
          const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
          await db.collection('memberships').add({
            data: {
              user_id: openid,
              start_date: now.toISOString().split('T')[0],
              end_date: endDate.toISOString().split('T')[0],
              source: 'invite_reward',
              is_active: true,
              created_at: now.toISOString()
            }
          })
        }
        await db.collection('invite_rewards').doc(rewards.data[0]._id).update({
          data: { reward_claimed: true }
        })
        return { code: 0, days: 7 }
      }

      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Invite error:', err)
    return { code: -1, message: err.message }
  }
}

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}