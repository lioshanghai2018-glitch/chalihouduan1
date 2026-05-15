Page({
  data: {
    isLoading: false,
    showSuccessModal: false,
    errorMsg: ''
  },

  onLoad(options) {
    if (options.invite_code) {
      wx.setStorageSync('pendingInviteCode', options.invite_code);
    }
  },

  handleLogin() {
    if (this.data.isLoading) return;

    this.setData({ isLoading: true, errorMsg: '' });

    // 直接调用云函数登录
    const app = getApp();
    app.getLogin().then(openid => {
      console.log('云函数登录成功', openid);
      const pendingInviteCode = wx.getStorageSync('pendingInviteCode');
      if (pendingInviteCode) {
        wx.removeStorageSync('pendingInviteCode');
        wx.navigateTo({
          url: '/pages/welcome/redeem/index?code=' + pendingInviteCode
        });
      } else {
        wx.reLaunch({ url: '/pages/index/index/index' });
      }
    }).catch(err => {
      console.error('登录失败', err);
      this.setData({ isLoading: false, errorMsg: '登录失败，请重试' });
    });
  },

  handleRedeem() {
    wx.navigateTo({ url: '/pages/welcome/redeem/index' });
  },

  closeModal() {
    this.setData({ showSuccessModal: false });
  },

  goHome() {
    this.setData({ showSuccessModal: false });
    wx.switchTab({ url: '/pages/index/index/index' });
  }
});