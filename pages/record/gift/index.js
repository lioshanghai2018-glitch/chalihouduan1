const mock = require('../../../utils/mock.js');

Page({
  data: {
    hostName: '',
    amount: '',
    date: '',
    recentGifts: []
  },
  onLoad() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    this.setData({ date: dateStr });
    this.loadRecentGifts();
  },
  loadRecentGifts() {
    const outRecords = mock.records.filter(r => r.direction === 'out').slice(0, 3);
    const recentGifts = outRecords.map(r => {
      return {
        ...r,
        typeName: r.remark || '其他'
      };
    });
    this.setData({ recentGifts });
  },
  onHostNameInput(e) {
    this.setData({ hostName: e.detail.value });
  },
  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },
  onQuickAmount(e) {
    const amount = e.currentTarget.dataset.amount;
    this.setData({ amount });
  },
  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },
  onSubmit() {
    const { hostName, amount } = this.data;
    if (!hostName) {
      wx.showToast({ title: '请输入请客姓名', icon: 'none' });
      return;
    }
    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' });
      return;
    }
    // 实际应该保存到服务器或本地存储
    wx.showToast({ title: '已记录', icon: 'none' });
    this.setData({
      hostName: '',
      amount: ''
    });
  },
  navigateBack() {
    wx.navigateBack();
  }
});