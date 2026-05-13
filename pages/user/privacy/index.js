Page({
  data: {
    privacyEnabled: false,
    hasPassword: false,
    password: '',
    confirmPassword: '',
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: ''
  },
  onLoad() {
    const privacyEnabled = wx.getStorageSync('privacyEnabled') || false;
    const hasPassword = !!wx.getStorageSync('privacyPassword');
    this.setData({ privacyEnabled, hasPassword });
  },
  goBack() {
    wx.navigateBack();
  },
  onTogglePrivacy(e) {
    const enabled = e.detail.value;
    if (enabled) {
      if (!this.data.hasPassword) {
        wx.showToast({ title: '请先设置密码', icon: 'none' });
        // 阻止开启
        this.setData({ privacyEnabled: false });
        return;
      }
    } else {
      if (this.data.hasPassword) {
        wx.showModal({
          title: '关闭隐私锁',
          content: '关闭后需输入当前密码确认',
          confirmColor: '#C0392B',
          success: (res) => {
            if (res.confirm) {
              wx.removeStorageSync('privacyEnabled');
              wx.removeStorageSync('privacyPassword');
              this.setData({ privacyEnabled: false, hasPassword: false });
              // 通知其他页面
              const app = getApp();
              app.globalData.needPassword = false;
              app.globalData.isUnlocked = false;
              wx.showToast({ title: '隐私锁已关闭', icon: 'none' });
            } else {
              this.setData({ privacyEnabled: true });
            }
          }
        });
        return;
      }
    }
    this.setData({ privacyEnabled: enabled });
    wx.setStorageSync('privacyEnabled', enabled);
    // 通知其他页面
    const app = getApp();
    app.globalData.needPassword = enabled;
  },
  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },
  onConfirmPasswordInput(e) {
    this.setData({ confirmPassword: e.detail.value });
  },
  onSavePassword() {
    const { password, confirmPassword } = this.data;
    if (!password || password.length !== 6) {
      wx.showToast({ title: '请输入6位密码', icon: 'none' });
      return;
    }
    if (password !== confirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }
    wx.setStorageSync('privacyPassword', password);
    wx.setStorageSync('privacyEnabled', true);
    this.setData({ hasPassword: true, privacyEnabled: true, password: '', confirmPassword: '' });
    wx.showToast({ title: '密码已保存', icon: 'none' });
  },
  onCurrentPasswordInput(e) {
    this.setData({ currentPassword: e.detail.value });
  },
  onNewPasswordInput(e) {
    this.setData({ newPassword: e.detail.value });
  },
  onConfirmNewPasswordInput(e) {
    this.setData({ confirmNewPassword: e.detail.value });
  },
  onChangePassword() {
    const { currentPassword, newPassword, confirmNewPassword } = this.data;
    const savedPassword = wx.getStorageSync('privacyPassword');
    if (currentPassword !== savedPassword) {
      wx.showToast({ title: '当前密码错误', icon: 'none' });
      return;
    }
    if (!newPassword || newPassword.length !== 6) {
      wx.showToast({ title: '新密码需6位', icon: 'none' });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none' });
      return;
    }
    wx.setStorageSync('privacyPassword', newPassword);
    this.setData({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    wx.showToast({ title: '密码已修改', icon: 'none' });
  },
  onClosePrivacy() {
    wx.showModal({
      title: '确认关闭',
      content: '确定要关闭隐私锁吗？',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('privacyEnabled');
          wx.removeStorageSync('privacyPassword');
          this.setData({ privacyEnabled: false, hasPassword: false });
          wx.showToast({ title: '隐私锁已关闭', icon: 'none' });
        }
      }
    });
  }
});
