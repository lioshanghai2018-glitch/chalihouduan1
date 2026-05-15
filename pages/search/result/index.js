Page({
  data: {
    searchName: '',
    keyword: '',
    receiveList: [],
    giveList: [],
    receiveTotal: 0,
    giveTotal: 0,
    hasResult: false
  },
  onLoad(options) {
    const name = decodeURIComponent(options.name || '');
    if (!name) { wx.showToast({ title: '搜索关键词不能为空', icon: 'none' }); setTimeout(() => wx.navigateBack(), 1000); return; }
    this.setData({ searchName: name });
    this.searchRecords(name);
  },
  searchRecords(name) {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    db.collection('records').where({ _openid: openid, name }).get().then(res => {
      const records = res.data || [];
      const receiveList = records.filter(r => r.direction === 'receive');
      const giveList = records.filter(r => r.direction === 'give');
      const receiveTotal = receiveList.reduce((s, r) => s + r.amount, 0);
      const giveTotal = giveList.reduce((s, r) => s + r.amount, 0);
      this.setData({ receiveList, giveList, receiveTotal, giveTotal, keyword: name, hasResult: receiveList.length > 0 || giveList.length > 0 });
    }).catch(() => { wx.showToast({ title: '搜索失败', icon: 'none' }); });
  },
  onSpeakTap() {
    const text = `${this.data.searchName}，共${this.data.receiveList.length + this.data.giveList.length}笔记录，收礼${this.data.receiveTotal}元，随礼${this.data.giveTotal}元`;
    wx.showToast({ title: text, icon: 'none' });
  },
  goToAdd() {
    wx.navigateTo({ url: '/pages/record/gift/index?name=' + encodeURIComponent(this.data.keyword) });
  },
  navigateBack() { wx.navigateBack(); }
});