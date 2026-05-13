const api = require('../../utils/api.js');

Page({
  data: {
    inviteCode: ''
  },
  onLoad(options) {
    if (options.invite_code) {
      this.setData({ inviteCode: options.invite_code });
      wx.setStorageSync('pendingInviteCode', options.invite_code);
    }
  },
  onLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          const pendingInviteCode = wx.getStorageSync('pendingInviteCode');
          if (pendingInviteCode) {
            wx.removeStorageSync('pendingInviteCode');
            wx.showModal({
              title: '邀请码待兑换',
              content: '您是通过邀请链接来的，是否现在兑换21天会员？',
              confirmText: '去兑换',
              cancelText: '先看看',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  wx.navigateTo({
                    url: '/pages/welcome/redeem/index?code=' + pendingInviteCode
                  });
                } else {
                  this.doLogin(res.code);
                }
              }
            });
            return;
          }
          this.doLogin(res.code);
        }
      }
    });
  },
  doLogin(code) {
    api.login(code).then(res => {
      wx.setStorageSync('userId', res.user.id);
      wx.setStorageSync('membership', res.membership);
      const privacyEnabled = wx.getStorageSync('privacyEnabled');
      if (privacyEnabled) {
        wx.redirectTo({ url: '/pages/user/lock/index' });
      } else {
        wx.switchTab({ url: '/pages/index/index/index' });
      }
    }).catch(err => {
      wx.showToast({ title: '登录失败', icon: 'none' });
    });
  },
  onRedeemCode() {
    wx.navigateTo({ url: '/pages/welcome/redeem/index' });
  }
});