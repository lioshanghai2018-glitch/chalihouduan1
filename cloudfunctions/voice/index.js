const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || ''
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions'

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, text } = event

  try {
    switch (action) {
      case 'query':
        return await processVoiceQuery(openid, text)
      default:
        return { code: -1, message: 'Unknown action: ' + action }
    }
  } catch (err) {
    console.error('Voice error:', err)
    return { code: -1, message: err.message }
  }
}

async function processVoiceQuery(openid, text) {
  if (!text || text.trim().length === 0) {
    return { code: -1, message: 'No text provided' }
  }
  const intent = await understandIntent(text)
  const result = await executeQuery(openid, intent)
  return result
}

async function understandIntent(text) {
  if (!DEEPSEEK_API_KEY) {
    return simpleIntentParser(text)
  }

  const prompt = `你是一个人情往来记账助手。用户用语音说了以下内容，请理解用户的意图并返回JSON格式的结果。

可能的意图类型：
1. query_person - 查询某人的礼金往来（如"李婷随了多少"、"张三给我随了多少"）
2. query_overview - 查询总览（如"我总共收了多少"、"收了多少钱"）
3. add_record - 添加记录（如"李婷随了500"、"给王五随了200"）

用户说的内容："${text}"

请只返回JSON，不要其他文字。格式：
{"type":"query_person/query_overview/add_record","name":"人名(如有)","direction":"receive/give(如有)","amount":金额(如有，单位元)}

示例：
"李婷随了多少" → {"type":"query_person","name":"李婷"}
"我总共收了多少" → {"type":"query_overview"}
"李婷随了500" → {"type":"add_record","name":"李婷","direction":"give","amount":500}
"给王五随了200" → {"type":"add_record","name":"王五","direction":"give","amount":200}`

  try {
    const axios = require('axios')
    const response = await axios.post(DEEPSEEK_API_URL, {
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: 200
    }, {
      headers: {
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    })

    const content = response.data.choices[0].message.content.trim()
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    return simpleIntentParser(text)
  } catch (err) {
    console.error('DeepSeek API error, falling back to simple parser:', err.message)
    return simpleIntentParser(text)
  }
}

function simpleIntentParser(text) {
  const result = { type: 'query_person', name: '', direction: '', amount: 0 }

  const amountMatch = text.match(/(\d+)(?:块|元)?/)
  if (amountMatch) {
    result.amount = parseInt(amountMatch[1])
  }

  if (text.includes('随了') || text.includes('给了') || text.includes('随礼') || text.includes('我给')) {
    result.direction = 'give'
  } else if (text.includes('收了') || text.includes('给我') || text.includes('挂礼') || text.includes('送礼')) {
    result.direction = 'receive'
  }

  const nameMatch = text.match(/([一-龥]{2,4})(?:随|给|收|挂|送)/)
  if (nameMatch) {
    result.name = nameMatch[1]
  } else {
    const nameMatch2 = text.match(/(?:随|给|收|挂|送)(?:了)?([一-龥]{2,4})/)
    if (nameMatch2) {
      result.name = nameMatch2[1]
    }
  }

  if (result.amount > 0 && result.name) {
    result.type = 'add_record'
  } else if (text.includes('总共') || text.includes('一共') || text.includes('总计') || text.includes('合计')) {
    result.type = 'query_overview'
  } else if (result.name) {
    result.type = 'query_person'
  }

  return result
}

async function executeQuery(openid, intent) {
  switch (intent.type) {
    case 'query_person':
      return await queryPerson(openid, intent.name)
    case 'query_overview':
      return await queryOverview(openid)
    case 'add_record':
      return {
        code: 0,
        data: {
          type: 'add_record',
          record: {
            name: intent.name,
            direction: intent.direction || 'receive',
            amount: intent.amount
          },
          message: `识别到：${intent.name}${intent.direction === 'give' ? '随' : '收'}了¥${intent.amount}，确认添加吗？`
        }
      }
    default:
      return { code: -1, message: '无法理解你的意思，请再说一次' }
  }
}

async function queryPerson(openid, name) {
  if (!name) {
    return { code: -1, message: '请告诉我你要查谁' }
  }

  const res = await db.collection('records')
    .where({ user_id: openid, name: name })
    .orderBy('date', 'desc')
    .limit(100)
    .get()

  if (res.data.length === 0) {
    return {
      code: 0,
      data: {
        type: 'query_result',
        records: [],
        message: `没有找到"${name}"的礼金记录`
      }
    }
  }

  let receiveTotal = 0
  let giveTotal = 0
  res.data.forEach(r => {
    if (r.direction === 'receive') receiveTotal += r.amount
    else giveTotal += r.amount
  })

  const balance = receiveTotal - giveTotal
  let balanceText = ''
  if (balance > 0) {
    balanceText = `他/她给你随了¥${giveTotal}，你收了¥${receiveTotal}，你多收了¥${balance}`
  } else if (balance < 0) {
    balanceText = `他/她给你随了¥${giveTotal}，你收了¥${receiveTotal}，你多出了¥${Math.abs(balance)}`
  } else {
    balanceText = `收支平衡，都是¥${receiveTotal}`
  }

  return {
    code: 0,
    data: {
      type: 'query_result',
      records: res.data,
      name,
      receiveTotal,
      giveTotal,
      balance,
      message: balanceText
    }
  }
}

async function queryOverview(openid) {
  const res = await db.collection('records')
    .where({ user_id: openid })
    .limit(5000)
    .get()

  let totalReceive = 0
  let totalGive = 0
  res.data.forEach(r => {
    if (r.direction === 'receive') totalReceive += r.amount
    else totalGive += r.amount
  })

  return {
    code: 0,
    data: {
      type: 'query_result',
      records: [],
      totalReceive,
      totalGive,
      balance: totalReceive - totalGive,
      message: `总共收礼¥${totalReceive}，随礼¥${totalGive}，差额¥${totalReceive - totalGive}`
    }
  }
}