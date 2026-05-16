const api = require('../../../utils/api.js')

Page({
  data: {
    isVip: false,
    redeemCode: '',
    memberStatus: '',
    daysLeft: 0,
    expireDate: ''
  },
  onLoad() { this.loadMembershipStatus(); },
  loadMembershipStatus() {
    api.getMembershipStatus().then(res => {
      if (res.code === 0 && res.data) {
        const m = res.data
        if (m.status === 'active') {
          this.setData({ isVip: true, memberStatus: 'active', daysLeft: m.days_left || 0, expireDate: m.expire_date || '' })
        } else {
          this.setData({ isVip: false, memberStatus: m.status || 'none', daysLeft: 0 })
        }
      } else {
        this.setData({ isVip: false, memberStatus: 'none', daysLeft: 0 })
      }
    }).catch(() => {})
  },
  goBack() { wx.navigateBack(); },
  onRedeemInput(e) { this.setData({ redeemCode: e.detail.value }); },
  onRedeem() {
    const code = this.data.redeemCode.trim()
    if (!code) { wx.showToast({ title: '请输入兑换码', icon: 'none' }); return; }
    api.redeem(code).then(res => {
      if (res.code === 0) {
        wx.showToast({ title: '兑换成功', icon: 'success' })
        this.setData({ redeemCode: '' })
        this.loadMembershipStatus()
      } else {
        wx.showToast({ title: res.message || '兑换失败', icon: 'none' })
      }
    }).catch(() => { wx.showToast({ title: '兑换失败', icon: 'none' }); })
  },
  onInviteFriends() { wx.navigateTo({ url: '/pages/user/invite/index' }); },
  onSubscribe() {
    api.subscribe().then(res => {
      if (res.code === 0) { wx.showToast({ title: '订阅成功', icon: 'success' }); this.loadMembershipStatus(); }
    }).catch(() => { wx.showToast({ title: '订阅失败', icon: 'none' }); })
  }
})