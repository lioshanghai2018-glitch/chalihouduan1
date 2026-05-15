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
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    db.collection('memberships').where({ _openid: openid, is_active: true }).orderBy('end_date', 'desc').limit(1).get().then(res => {
      if (res.data && res.data.length > 0) {
        const membership = res.data[0];
        const now = new Date();
        const endDate = new Date(membership.end_date);
        const isActive = endDate > now;
        const daysLeft = isActive ? Math.ceil((endDate - now) / (24 * 60 * 60 * 1000)) : 0;
        this.setData({ isVip: isActive, memberStatus: isActive ? 'active' : 'expired', daysLeft, expireDate: membership.end_date });
      } else {
        this.setData({ isVip: false, memberStatus: 'none', daysLeft: 0 });
      }
    }).catch(() => {});
  },
  goBack() { wx.navigateBack(); },
  onRedeemInput(e) { this.setData({ redeemCode: e.detail.value }); },
  onRedeem() {
    const code = this.data.redeemCode.trim();
    if (!code) { wx.showToast({ title: '请输入兑换码', icon: 'none' }); return; }
    wx.cloud.callFunction({ name: 'membership', data: { action: 'redeem', code } }).then(res => {
      if (res.result && res.result.success) {
        wx.showToast({ title: '兑换成功', icon: 'success' });
        this.setData({ redeemCode: '' });
        this.loadMembershipStatus();
      } else {
        wx.showToast({ title: res.result.error || '兑换失败', icon: 'none' });
      }
    }).catch(() => { wx.showToast({ title: '兑换失败', icon: 'none' }); });
  },
  onInviteFriends() { wx.navigateTo({ url: '/pages/user/invite/index' }); },
  onSubscribe() {
    wx.cloud.callFunction({ name: 'membership', data: { action: 'subscribe' } }).then(res => {
      if (res.result && res.result.success) { wx.showToast({ title: '订阅成功', icon: 'success' }); this.loadMembershipStatus(); }
    }).catch(() => { wx.showToast({ title: '订阅失败', icon: 'none' }); });
  }
});