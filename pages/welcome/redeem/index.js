const api = require('../../../utils/api.js');

Page({
  data: {
    code: '',
    loading: false,
    error: ''
  },
  onLoad(options) {
    if (options.invite_code) {
      this.setData({ code: options.invite_code });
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

    api.redeem(code).then(res => {
      wx.showModal({
        title: '兑换成功',
        content: '已获得' + res.days + '天会员，赶快去记录礼金吧！',
        showCancel: false,
        success: () => {
          wx.navigateBack();
        }
      });
    }).catch(err => {
      this.setData({ error: err.msg || '兑换失败', loading: false });
    });
  },
  onTryFree() {
    api.login('trial').then(res => {
      wx.setStorageSync('userId', res.user.id);
      wx.setStorageSync('membership', res.membership);
      wx.showModal({
        title: '已开通',
        content: '已获得7天免费体验，开始记录礼金吧！',
        showCancel: false,
        success: () => {
          wx.switchTab({ url: '/pages/index/index/index' });
        }
      });
    }).catch(() => {
      wx.showToast({ title: '开通失败', icon: 'none' });
    });
  },
  onBack() {
    wx.navigateBack();
  }
});