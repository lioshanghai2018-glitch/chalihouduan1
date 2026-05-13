const api = require('../../../utils/api.js');

Page({
  data: {
    isVip: false,
    redeemCode: '',
    memberStatus: '',
    daysLeft: 0,
    expireDate: ''
  },
  onLoad() {
    this.loadMembershipStatus();
  },
  loadMembershipStatus() {
    api.getMembershipStatus().then(res => {
      this.setData({
        isVip: res.status === 'active',
        memberStatus: res.status,
        daysLeft: res.days_left || 0,
        expireDate: res.expire_date || ''
      });
    }).catch(() => {});
  },
  goBack() {
    wx.navigateBack();
  },
  onRedeemInput(e) {
    this.setData({ redeemCode: e.detail.value });
  },
  onRedeem() {
    const code = this.data.redeemCode.trim();
    if (!code) {
      wx.showToast({ title: '请输入兑换码', icon: 'none' });
      return;
    }
    api.redeem(code).then(res => {
      wx.showToast({ title: '兑换成功，获得' + res.days + '天会员', icon: 'success' });
      this.setData({ redeemCode: '' });
      this.loadMembershipStatus();
    }).catch(err => {
      wx.showToast({ title: err.msg || '兑换失败', icon: 'none' });
    });
  },
  onInviteFriends() {
    wx.navigateTo({ url: '/pages/user/invite/index' });
  },
  onSubscribe() {
    api.subscribe().then(res => {
      wx.showToast({ title: '订阅成功', icon: 'success' });
      this.loadMembershipStatus();
    }).catch(() => {
      wx.showToast({ title: '订阅失败', icon: 'none' });
    });
  }
});