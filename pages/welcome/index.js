Page({
  data: {
    inviteCode: ''
  },
  onLoad(options) {
    // 如果URL带有invite_code，这是通过邀请链接进入的
    if (options.invite_code) {
      this.setData({ inviteCode: options.invite_code });
      // 存储邀请码，待登录后使用
      wx.setStorageSync('pendingInviteCode', options.invite_code);
    }
  },
  onLogin() {
    wx.login({
      success: (res) => {
        if (res.code) {
          // 检查是否有待处理的邀请码
          const pendingInviteCode = wx.getStorageSync('pendingInviteCode');
          if (pendingInviteCode) {
            // 清除待处理的邀请码
            wx.removeStorageSync('pendingInviteCode');
            // 引导用户去兑换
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
                  this.completeLogin();
                }
              }
            });
            return;
          }

          this.completeLogin();
        }
      }
    });
  },
  completeLogin() {
    const membership = wx.getStorageSync('membership');
    if (!membership || !membership.expireDate) {
      const expire = new Date();
      expire.setDate(expire.getDate() + 7);
      wx.setStorageSync('membership', {
        level: 'vip',
        planType: '新用户体验',
        expireDate: expire.toISOString().split('T')[0]
      });
      wx.setStorageSync('isNewUser', true);
    }
    const privacyEnabled = wx.getStorageSync('privacyEnabled');
    if (privacyEnabled) {
      wx.redirectTo({ url: '/pages/user/lock/index' });
    } else {
      wx.switchTab({ url: '/pages/index/index/index' });
    }
  },
  onRedeemCode() {
    wx.navigateTo({ url: '/pages/welcome/redeem/index' });
  }
});