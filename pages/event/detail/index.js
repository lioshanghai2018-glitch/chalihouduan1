const api = require('../../../utils/api.js')

Page({
  data: {
    event: {},
    eventId: '',
    records: [],
    receivedTotal: 0,
    givenTotal: 0,
    balance: 0,
    balanceAbs: '0'
  },

  onLoad(options) {
    const eventId = options.id || ''
    let personName = options.name || ''
    if (personName) personName = decodeURIComponent(personName)
    this.setData({ eventId })
    if (eventId) {
      this.loadEventAndRecords(eventId, personName)
    } else if (personName) {
      this.loadRecordsByName(personName)
    }
  },

  loadEventAndRecords(eventId, personName) {
    console.error('[event-detail] loadEventAndRecords id:', eventId, 'name:', personName)
    api.getEvent(eventId).then(res => {
      console.error('[event-detail] getEvent res:', JSON.stringify(res))
      if (res.code === 0 && res.data) {
        const e = res.data
        const d = new Date(e.event_date)
        this.setData({
          event: {
            ...e,
            dateDisplay: d.getFullYear() + '年' + (d.getMonth()+1) + '月' + d.getDate() + '日 ' + (e.event_time || '')
          }
        })
        const name = personName || e.name || ''
        console.error('[event-detail] will query records for name:', name)
        if (name) this.queryRecords(name)
      }
    }).catch(err => {
      console.error('load event error', err)
    })
  },

  loadRecordsByName(name) {
    if (name) name = decodeURIComponent(name)
    this.setData({
      event: {
        name: name,
        event_type: '',
        dateDisplay: '',
        location: ''
      }
    })
    this.queryRecords(name)
  },

  queryRecords(name) {
    console.error('[event-detail] queryRecords name:', name)
    api.getSummary(name).then(res => {
      console.error('[event-detail] getSummary res:', JSON.stringify(res))
      if (res.code === 0 && res.data) {
        const records = res.data.records || []
        const received = res.data.receiveTotal || 0
        const given = res.data.giveTotal || 0
        const processed = records.map(r => {
          const d = new Date(r.date)
          return { ...r, dateShort: (d.getMonth()+1) + '.' + d.getDate() }
        })
        const balance = received - given
        this.setData({
          records: processed,
          receivedTotal: received.toLocaleString(),
          givenTotal: given.toLocaleString(),
          balance,
          balanceAbs: Math.abs(balance).toLocaleString()
        })
      }
    }).catch(err => {
      console.error('[queryRecords] error:', err)
    })
  },

  onDeleteEvent() {
    const { eventId } = this.data
    if (!eventId) return
    wx.showModal({
      title: '确认删除',
      content: '确认删除「' + this.data.event.name + '」宴席信息？',
      confirmText: '删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteEvent(eventId).then(() => {
            wx.showToast({ title: '已删除', icon: 'none' })
            setTimeout(() => wx.navigateBack(), 1000)
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },

  noop() {}
})