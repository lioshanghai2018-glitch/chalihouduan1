Page({
  data: {
    code: '',
    loading: false,
    error: ''
  },
  onLoad(options) {
    // 如果URL带有invite_code或code，存储待兑换
    if (options.invite_code) {
      this.setData({ code: options.invite_code });
      wx.setStorageSync('pendingInviteCode', options.invite_code);
    } else if (options.code) {
      this.setData({ code: options.code });
    }
  },
  onCodeInput(e) {
    this.setData({
      code: e.detail.value.toUpperCase(),
      error: ''
    });
  },
  onRedeem() {
    const { code } = this.data;
    if (!code || code.length < 8) {
      this.setData({ error: '请输入8位兑换码' });
      return;
    }

    this.setData({ loading: true, error: '' });

    // 实际API调用
    // wx.request({
    //   url: '/api/membership/redeem',
    //   method: 'POST',
    //   data: { code },
    //   success: (res) => {
    //     if (res.data.success) {
    //       // 写入会员状态
    //       const expire = new Date();
    //       expire.setDate(expire.getDate() + 21);
    //       wx.setStorageSync('membership', {
    //         level: 'vip',
    //         planType: '邀请兑换',
    //         expireDate: expire.toISOString().split('T')[0]
    //       });
    //       wx.showModal({
    //         title: '兑换成功',
    //         content: '已获得21天会员，赶快去记录礼金吧！',
    //         showCancel: false,
    //         success: () => {
    //           wx.navigateBack();
    //         }
    //       });
    //     } else {
    //       this.setData({ error: res.data.message || '兑换失败', loading: false });
    //     }
    //   },
    //   fail: () => {
    //     this.setData({ error: '网络错误，请重试', loading: false });
    //   }
    // });

    // 模拟成功并写入会员状态
    setTimeout(() => {
      const expire = new Date();
      expire.setDate(expire.getDate() + 21);
      wx.setStorageSync('membership', {
        level: 'vip',
        planType: '邀请兑换',
        expireDate: expire.toISOString().split('T')[0]
      });
      wx.showModal({
        title: '兑换成功',
        content: '已获得21天会员，赶快去记录礼金吧！',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
    }, 1000);
  },
  onTryFree() {
    // 新用户体验7天
    const expire = new Date();
    expire.setDate(expire.getDate() + 7);
    wx.setStorageSync('membership', {
      level: 'vip',
      planType: '新用户体验',
      expireDate: expire.toISOString().split('T')[0]
    });
    wx.showModal({
      title: '已开通',
      content: '已获得7天免费体验，开始记录礼金吧！',
      showCancel: false,
      success: () => {
        wx.switchTab({ url: '/pages/index/index/index' });
      }
    });
  },
  onBack() {
    wx.navigateBack();
  }
});