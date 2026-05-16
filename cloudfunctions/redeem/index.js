const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, code, count, days, note, status, adminKey } = event

  try {
    switch (action) {
      case 'generate':
        return await generateCodes(openid, count || 10, days || 30, note || '', adminKey)
      case 'use':
        return await useCode(openid, code)
      case 'list':
        return await listCodes(openid, status, adminKey)
      case 'revoke':
        return await revokeCode(openid, event.codeId, adminKey)
      case 'stats':
        return await getStats(openid, adminKey)
      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Redeem error:', err)
    return { code: -1, message: err.message }
  }
}

function generateRandomCode(length) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

async function generateCodes(openid, count, days, note, adminKey) {
  const ADMIN_KEY = process.env.ADMIN_KEY || 'chali2026admin'

  if (adminKey !== ADMIN_KEY) {
    return { code: -1, message: 'Admin verification failed' }
  }

  if (count < 1 || count > 100) {
    return { code: -1, message: 'Count must be between 1 and 100' }
  }

  if (days < 1 || days > 3650) {
    return { code: -1, message: 'Days must be between 1 and 3650' }
  }

  const now = new Date().toISOString()
  const codes = []

  for (let i = 0; i < count; i++) {
    let codeStr = generateRandomCode(8)

    let exists = await db.collection('invite_codes')
      .where({ code: codeStr })
      .count()

    let attempts = 0
    while (exists.total > 0 && attempts < 10) {
      codeStr = generateRandomCode(8)
      exists = await db.collection('invite_codes')
        .where({ code: codeStr })
        .count()
      attempts++
    }

    if (exists.total > 0) continue

    await db.collection('invite_codes').add({
      data: {
        user_id: openid,
        code: codeStr,
        days: days,
        status: 'available',
        used_by: '',
        used_at: null,
        note: note || '',
        created_at: now,
        expire_at: null
      }
    })

    codes.push(codeStr)
  }

  return {
    code: 0,
    data: { codes, count: codes.length },
    message: `Generated ${codes.length} codes, each grants ${days} days`
  }
}

async function useCode(openid, code) {
  if (!code || code.length < 6) {
    return { code: -1, message: 'Please enter a valid code' }
  }

  const codeRes = await db.collection('invite_codes')
    .where({ code: code.toUpperCase() })
    .get()

  if (codeRes.data.length === 0) {
    return { code: -1, message: 'Invalid code' }
  }

  const codeDoc = codeRes.data[0]

  if (codeDoc.status !== 'available') {
    if (codeDoc.status === 'used') return { code: -1, message: 'This code has already been used' }
    if (codeDoc.status === 'revoked') return { code: -1, message: 'This code has been revoked' }
    if (codeDoc.status === 'expired') return { code: -1, message: 'This code has expired' }
    return { code: -1, message: 'This code is not available' }
  }

  if (codeDoc.expire_at) {
    const expireDate = new Date(codeDoc.expire_at)
    if (expireDate < new Date()) {
      await db.collection('invite_codes').doc(codeDoc._id).update({
        data: { status: 'expired' }
      })
      return { code: -1, message: 'This code has expired' }
    }
  }

  if (codeDoc.used_by === openid) {
    return { code: -1, message: 'You have already used this code' }
  }

  const now = new Date().toISOString()

  await db.collection('invite_codes').doc(codeDoc._id).update({
    data: {
      status: 'used',
      used_by: openid,
      used_at: now
    }
  })

  const membershipRes = await db.collection('memberships')
    .where({ user_id: openid })
    .get()

  let endDate = new Date()
  endDate.setDate(endDate.getDate() + (codeDoc.days || 30))

  if (membershipRes.data.length > 0) {
    let latestEnd = ''
    membershipRes.data.forEach(m => {
      if (m.end_date > latestEnd) latestEnd = m.end_date
    })
    if (latestEnd > now.split('T')[0]) {
      const extendedEnd = new Date(latestEnd)
      extendedEnd.setDate(extendedEnd.getDate() + (codeDoc.days || 30))
      endDate.setTime(extendedEnd.getTime())
    }
  }

  // Deactivate existing memberships
  await db.collection('memberships').where({ user_id: openid }).update({ data: { is_active: false } })

  // Create new membership
  await db.collection('memberships').add({
    data: {
      user_id: openid,
      start_date: now.split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      source: 'redeem',
      is_active: true,
      order_id: code,
      created_at: now,
      updated_at: now
    }
  })

  return {
    code: 0,
    data: {
      end_date: endDate.toISOString().split('T')[0],
      days_added: codeDoc.days || 30
    },
    message: `Redeemed successfully! ${codeDoc.days || 30} days added, valid until ${endDate.toISOString().split('T')[0]}`
  }
}

async function listCodes(openid, status, adminKey) {
  const ADMIN_KEY = process.env.ADMIN_KEY || 'chali2026admin'

  if (adminKey !== ADMIN_KEY) {
    const res = await db.collection('invite_codes')
      .where({ used_by: openid })
      .get()
    return { code: 0, data: res.data }
  }

  let query = {}
  if (status && ['available', 'used', 'revoked', 'expired'].includes(status)) {
    query.status = status
  }

  const res = await db.collection('invite_codes')
    .where(query)
    .orderBy('created_at', 'desc')
    .limit(1000)
    .get()

  return { code: 0, data: res.data }
}

async function revokeCode(openid, codeId, adminKey) {
  const ADMIN_KEY = process.env.ADMIN_KEY || 'chali2026admin'
  if (adminKey !== ADMIN_KEY) {
    return { code: -1, message: 'Admin verification failed' }
  }

  if (!codeId) {
    return { code: -1, message: 'Code ID is required' }
  }

  const codeRes = await db.collection('invite_codes').doc(codeId).get()
  if (codeRes.data.status === 'used') {
    return { code: -1, message: 'Cannot revoke a used code' }
  }

  await db.collection('invite_codes').doc(codeId).update({
    data: { status: 'revoked' }
  })

  return { code: 0, message: 'Code revoked' }
}

async function getStats(openid, adminKey) {
  const ADMIN_KEY = process.env.ADMIN_KEY || 'chali2026admin'
  if (adminKey !== ADMIN_KEY) {
    return { code: -1, message: 'Admin verification failed' }
  }

  const [available, used, revoked, expired] = await Promise.all([
    db.collection('invite_codes').where({ status: 'available' }).count(),
    db.collection('invite_codes').where({ status: 'used' }).count(),
    db.collection('invite_codes').where({ status: 'revoked' }).count(),
    db.collection('invite_codes').where({ status: 'expired' }).count()
  ])

  return {
    code: 0,
    data: {
      available: available.total,
      used: used.total,
      revoked: revoked.total,
      expired: expired.total,
      total: available.total + used.total + revoked.total + expired.total
    }
  }
}