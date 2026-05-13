const api = require('../../../utils/api.js');

Page({
  data: {
    searchName: '',
    receiveList: [],
    giveList: [],
    receiveTotal: 0,
    giveTotal: 0
  },
  onLoad(options) {
    const name = decodeURIComponent(options.name || '');
    if (!name) {
      wx.showToast({ title: '搜索关键词不能为空', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1000);
      return;
    }
    this.setData({ searchName: name });
    this.searchRecords(name);
  },
  searchRecords(name) {
    Promise.all([
      api.searchRecord(name),
      api.getSummary(name)
    ]).then(([recordsRes, summaryRes]) => {
      const receiveList = recordsRes.records.filter(r => r.direction === 'receive');
      const giveList = recordsRes.records.filter(r => r.direction === 'give');
      this.setData({
        receiveList,
        giveList,
        receiveTotal: summaryRes.receive_total,
        giveTotal: summaryRes.give_total
      });
    }).catch(() => {
      wx.showToast({ title: '搜索失败', icon: 'none' });
    });
  },
  onSpeakTap() {
    const text = `${this.data.searchName}，共${this.data.receiveList.length + this.data.giveList.length}笔记录，收礼${this.data.receiveTotal}元，随礼${this.data.giveTotal}元`;
    wx.showToast({ title: text, icon: 'none' });
  },
  navigateBack() {
    wx.navigateBack();
  }
});