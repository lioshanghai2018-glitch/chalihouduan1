const api = require('../../../utils/api.js');

Page({
  data: {
    isVip: false,
    privacyEnabled: false,
    showPasswordModal: false,
    password: '',
    showPasswordError: false,
    expireDate: '',
    memberStatus: '',
    daysLeft: 0
  },
  onLoad() {
    const app = getApp();
    if (app.globalData.needPassword) {
      this.setData({ showPasswordModal: true });
      app.globalData.needPassword = false;
    }
  },
  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    this.loadUserInfo();
  },
  loadUserInfo() {
    api.getUserInfo().then(res => {
      const membership = res.membership || {};
      const today = new Date().toISOString().split('T')[0];
      const isExpired = membership.expire_date && membership.expire_date < today;
      const isVip = membership.plan_type && membership.plan_type !== 'trial' && !isExpired;
      const privacyEnabled = wx.getStorageSync('privacyEnabled') || false;
      this.setData({
        isVip,
        privacyEnabled,
        expireDate: membership.expire_date || '',
        memberStatus: isExpired ? 'expired' : (isVip ? 'active' : 'none'),
        daysLeft: membership.days_left || 0
      });
    }).catch(() => {});
  },
  onKeyTap(e) {
    const key = e.currentTarget.dataset.key;
    if (this.data.password.length < 6) {
      const newPassword = this.data.password + key;
      this.setData({ password: newPassword, showPasswordError: false });

      if (newPassword.length === 6) {
        this.checkPassword(newPassword);
      }
    }
  },
  onKeyDelete() {
    if (this.data.password.length > 0) {
      const newPassword = this.data.password.slice(0, -1);
      this.setData({ password: newPassword, showPasswordError: false });
    }
  },
  checkPassword(password) {
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (password === savedPassword) {
      const app = getApp();
      app.globalData.isUnlocked = true;
      app.globalData.needPassword = false;
      this.setData({ password: '', showPasswordModal: false, showPasswordError: false });
      wx.switchTab({
        url: '/pages/index/index/index'
      });
    } else {
      this.setData({ showPasswordError: true, password: '' });
    }
  },
  goMembership() {
    wx.navigateTo({ url: '/pages/user/membership/index' });
  },
  goPrivacy() {
    wx.navigateTo({ url: '/pages/user/privacy/index' });
  },
  goInvite() {
    wx.navigateTo({ url: '/pages/user/invite/index' });
  },
  onHelp() {
    wx.showToast({ title: '帮助功能开发中', icon: 'none' });
  },
  onContact() {
    wx.showToast({ title: '客服功能开发中', icon: 'none' });
  },
  onAbout() {
    wx.showToast({ title: '关于我们开发中', icon: 'none' });
  }
});