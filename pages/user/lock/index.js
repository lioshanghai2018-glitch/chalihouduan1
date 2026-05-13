Page({
  data: {
    password: '',
    showError: false,
    noPasswordSet: false
  },
  onLoad() {
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (!savedPassword) {
      // 如果没有设置密码，自动解锁并跳转回来源页
      this.setData({ noPasswordSet: true });
      const app = getApp();
      app.globalData.isUnlocked = true;
      app.globalData.needPassword = false;
      wx.showToast({ title: '未设置密码，已解锁', icon: 'none' });
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index/index' });
      }, 1000);
    }
  },
  onKeyTap(e) {
    const key = e.currentTarget.dataset.key;
    if (this.data.password.length < 6) {
      const newPassword = this.data.password + key;
      this.setData({ password: newPassword, showError: false });

      if (newPassword.length === 6) {
        this.checkPassword(newPassword);
      }
    }
  },
  onKeyDelete() {
    if (this.data.password.length > 0) {
      const newPassword = this.data.password.slice(0, -1);
      this.setData({ password: newPassword, showError: false });
    }
  },
  checkPassword(password) {
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (password === savedPassword) {
      const app = getApp();
      app.globalData.isUnlocked = true;
      app.globalData.needPassword = false;
      wx.showToast({ title: '解锁成功', icon: 'none' });
      setTimeout(() => {
        wx.switchTab({ url: '/pages/index/index/index' });
      }, 1000);
    } else {
      this.setData({ showError: true, password: '' });
    }
  },
  onBack() {
    wx.navigateBack();
  }
});