Page({
  data: {
    isVip: false,
    redeemCode: ''
  },
  onLoad() {
    const membership = wx.getStorageSync('membership') || {};
    const today = new Date().toISOString().split('T')[0];
    const isVip = membership.level === 'vip' && membership.expireDate >= today;
    this.setData({ isVip });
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
    // 实际应该调用API校验兑换码
    // wx.request({
    //   url: '/api/membership/redeem',
    //   method: 'POST',
    //   data: { code },
    //   success: (res) => {
    //     if (res.data.success) {
    //       wx.showToast({ title: '兑换成功', icon: 'success' });
    //       this.setData({ isVip: true, redeemCode: '' });
    //     } else {
    //       wx.showToast({ title: '兑换码无效', icon: 'none' });
    //     }
    //   }
    // });
    wx.showToast({ title: '兑换功能开发中', icon: 'none' });
  },
  onInviteFriends() {
    // 跳转到邀请页
    wx.navigateTo({ url: '/pages/user/invite/index' });
  },
  onSubscribe() {
    // 实际应该调用微信支付
    wx.showToast({ title: '支付功能开发中', icon: 'none' });
    // 支付成功后:
    // const expireDate = new Date();
    // expireDate.setMonth(expireDate.getMonth() + 1);
    // wx.setStorageSync('membership', {
    //   level: 'vip',
    //   planType: '连续包月',
    //   expireDate: expireDate.toISOString().split('T')[0]
    // });
    // this.setData({ isVip: true });
  }
});