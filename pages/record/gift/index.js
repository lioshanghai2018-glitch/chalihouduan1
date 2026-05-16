const api = require('../../../utils/api.js')

Page({
  data: {
    hostName: '',
    amount: '',
    date: '',
    remark: '',
    recentGifts: []
  },
  onLoad() {
    const now = new Date()
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`
    this.setData({ date: dateStr })
    this.loadRecentGifts()
  },
  loadRecentGifts() {
    api.searchRecord('').then(res => {
      const records = (res.data || []).filter(r => r.direction === 'give').slice(0, 3)
      const recentGifts = records.map(r => ({ ...r, id: r._id, typeName: r.note || '其他' }))
      this.setData({ recentGifts })
    }).catch(() => {})
  },
  onHostNameInput(e) { this.setData({ hostName: e.detail.value }); },
  onAmountInput(e) { this.setData({ amount: e.detail.value }); },
  onQuickAmount(e) { this.setData({ amount: e.currentTarget.dataset.amount }); },
  onDateChange(e) { this.setData({ date: e.detail.value }); },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },
  onQuickRemark(e) { this.setData({ remark: e.currentTarget.dataset.remark }); },
  onSubmit() {
    const { hostName, amount, date, remark } = this.data
    if (!hostName) { wx.showToast({ title: '请输入请客姓名', icon: 'none' }); return; }
    const amountNum = parseFloat(amount)
    if (!amount || isNaN(amountNum) || amountNum <= 0) { wx.showToast({ title: '请输入有效金额', icon: 'none' }); return; }
    const app = getApp()
    const openid = app.globalData.openid
    if (!openid) { wx.showToast({ title: '用户未登录', icon: 'none' }); return; }
    api.createRecord({ name: hostName, amount: amountNum, direction: 'give', date: date, note: remark, book_id: '' }).then(res => {
      wx.showToast({ title: '已记录', icon: 'none' })
      this.setData({ hostName: '', amount: '', remark: '' })
      const prevTotal = app.globalData.giftTotal || 0
      const prevCount = app.globalData.giftCount || 0
      app.globalData.giftTotal = prevTotal + amountNum
      app.globalData.giftCount = prevCount + 1
      this.loadRecentGifts()
      setTimeout(() => { wx.navigateBack(); }, 800)
    }).catch(err => {
      console.error('add record error:', err)
      wx.showToast({ title: '记录失败: ' + (err.message || ''), icon: 'none', duration: 2000 })
    })
  },
  navigateBack() { wx.navigateBack(); }
})