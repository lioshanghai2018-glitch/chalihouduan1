App({
  globalData: {
    userId: null,
    openid: null,
    currentBookId: null,
    searchName: '',
    voiceResult: null,
    ocrPhotos: [],
    ocrResults: [],
    needPassword: false,
    isUnlocked: false
  },
  onLaunch() {
    wx.cloud.init({
      env: 'cloud1-d2gm0lqju44604403',
      traceUser: true
    });
    this.checkLogin();
  },
  checkLogin() {
    const openid = wx.getStorageSync('openid');
    if (openid) {
      this.globalData.openid = openid;
      this.globalData.userId = openid;
    }
  },
  getLogin() {
    if (this.globalData.openid) {
      return Promise.resolve(this.globalData.openid);
    }
    return new Promise((resolve, reject) => {
      wx.cloud.callFunction({
        name: 'login',
        data: {}
      }).then(res => {
        console.log('login result:', res);
        if (res.result && res.result.openid) {
          this.globalData.openid = res.result.openid;
          this.globalData.userId = res.result.openid;
          wx.setStorageSync('openid', res.result.openid);
          resolve(res.result.openid);
        } else {
          reject(new Error('Login failed: ' + JSON.stringify(res.result)));
        }
      }).catch(err => {
        console.error('cloud callFunction error:', err);
        reject(err);
      });
    });
  }
});