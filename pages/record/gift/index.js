const api = require('../../../utils/api.js');

Page({
  data: {
    hostName: '',
    amount: '',
    date: '',
    recentGifts: [],
    bookList: [],
    selectedBookId: null
  },
  onLoad() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    this.setData({ date: dateStr });
    this.loadRecentGifts();
    this.loadBookList();
  },
  loadBookList() {
    api.getBookList().then(res => {
      this.setData({ bookList: res.books });
    }).catch(() => {});
  },
  loadRecentGifts() {
    api.searchRecord('').then(res => {
      const outRecords = res.records.filter(r => r.direction === 'give').slice(0, 3);
      const recentGifts = outRecords.map(r => {
        return {
          ...r,
          typeName: r.remark || '其他'
        };
      });
      this.setData({ recentGifts });
    }).catch(() => {});
  },
  onHostNameInput(e) {
    this.setData({ hostName: e.detail.value });
  },
  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },
  onBookChange(e) {
    const index = e.detail.value;
    const book = this.data.bookList[index];
    this.setData({ selectedBookId: book.id, selectedBookIndex: index });
  },
  onQuickAmount(e) {
    const amount = e.currentTarget.dataset.amount;
    this.setData({ amount });
  },
  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },
  onSubmit() {
    const { hostName, amount, selectedBookId, date } = this.data;
    if (!hostName) {
      wx.showToast({ title: '请输入请客姓名', icon: 'none' });
      return;
    }
    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' });
      return;
    }
    if (!selectedBookId) {
      wx.showToast({ title: '请选择簿', icon: 'none' });
      return;
    }
    api.createRecord({
      book_id: selectedBookId,
      name: hostName,
      amount: amountNum,
      direction: 'give',
      record_date: date
    }).then(() => {
      wx.showToast({ title: '已记录', icon: 'none' });
      this.setData({ hostName: '', amount: '' });
    }).catch(() => {
      wx.showToast({ title: '记录失败', icon: 'none' });
    });
  },
  navigateBack() {
    wx.navigateBack();
  }
});