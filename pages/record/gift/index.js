Page({
  data: {
    hostName: '',
    amount: '',
    date: '',
    recentGifts: [],
    bookList: [],
    selectedBookId: null,
    selectedBookIndex: 0
  },
  onLoad() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    this.setData({ date: dateStr });
    this.loadRecentGifts();
    this.loadBookList();
  },
  loadBookList() {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    db.collection('books').where({ _openid: openid }).get().then(res => {
      const books = res.data || [];
      let selectedBookIndex = 0;
      if (this.data.selectedBookId) {
        const idx = books.findIndex(b => b._id === this.data.selectedBookId);
        if (idx > -1) selectedBookIndex = idx;
      }
      this.setData({ bookList: books, selectedBookIndex });
    }).catch(() => {});
  },
  loadRecentGifts() {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    db.collection('records').where({ _openid: openid, direction: 'give' }).orderBy('date', 'desc').limit(3).get().then(res => {
      const recentGifts = (res.data || []).map(r => ({ ...r, id: r._id, typeName: r.note || '其他' }));
      this.setData({ recentGifts });
    }).catch(() => {});
  },
  onHostNameInput(e) { this.setData({ hostName: e.detail.value }); },
  onAmountInput(e) { this.setData({ amount: e.detail.value }); },
  onBookChange(e) {
    const index = e.detail.value;
    const book = this.data.bookList[index];
    if (!book) return;
    this.setData({ selectedBookId: book._id, selectedBookIndex: index });
  },
  onQuickAmount(e) { this.setData({ amount: e.currentTarget.dataset.amount }); },
  onDateChange(e) { this.setData({ date: e.detail.value }); },
  onSubmit() {
    const { hostName, amount, selectedBookId, date } = this.data;
    if (!hostName) { wx.showToast({ title: '请输入请客姓名', icon: 'none' }); return; }
    const amountNum = parseFloat(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) { wx.showToast({ title: '请输入有效金额', icon: 'none' }); return; }
    if (!selectedBookId) { wx.showToast({ title: '请选择簿', icon: 'none' }); return; }
    const openid = getApp().globalData.openid;
    if (!openid) { wx.showToast({ title: '用户未登录', icon: 'none' }); return; }
    const db = wx.cloud.database();
    console.log('submit gift record:', { book_id: selectedBookId, name: hostName, amount: amountNum, direction: 'give', date });
    db.collection('records').add({
      data: { book_id: selectedBookId, name: hostName, amount: amountNum, direction: 'give', date: date, created_at: new Date() }
    }).then(res => {
      console.log('record added:', res);
      wx.showToast({ title: '已记录', icon: 'none' });
      this.setData({ hostName: '', amount: '' });
    }).catch(err => {
      console.error('add record error:', err);
      wx.showToast({ title: '记录失败: ' + (err.message || err.errMsg || ''), icon: 'none', duration: 2000 });
    });
  },
  navigateBack() { wx.navigateBack(); }
});