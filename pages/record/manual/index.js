Page({
  data: {
    books: [],
    selectedBook: null,
    direction: 'receive',
    name: '',
    amount: '',
    remark: '',
    addedList: [],
    showBookPicker: false
  },
  onLoad(options) { this.loadBooks(options.bookId); },
  loadBooks(bookId) {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    db.collection('books').where({ _openid: openid }).get().then(res => {
      const books = res.data || [];
      let selectedBook = books[0] || null;
      if (bookId) {
        const found = books.find(b => b._id === bookId);
        if (found) selectedBook = found;
      }
      this.setData({ books, selectedBook });
    }).catch(() => {});
  },
  onDirectionChange(e) { this.setData({ direction: e.currentTarget.dataset.direction }); },
  onNameInput(e) { this.setData({ name: e.detail.value }); },
  onAmountInput(e) { this.setData({ amount: e.detail.value }); },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },
  toggleBookPicker() { this.setData({ showBookPicker: !this.data.showBookPicker }); },
  selectBook(e) { this.setData({ selectedBook: e.currentTarget.dataset.book, showBookPicker: false }); },
  onContinueAdd() {
    const { name, amount, remark, direction, addedList, selectedBook } = this.data;
    if (!name || !amount) { wx.showToast({ title: '请输入姓名和金额', icon: 'none' }); return; }
    const newItem = { id: Date.now(), name, amount: parseFloat(amount), remark, direction, book_id: selectedBook ? selectedBook._id : null };
    this.setData({ addedList: [...addedList, newItem], name: '', amount: '', remark: '' });
  },
  onRemoveItem(e) { this.setData({ addedList: this.data.addedList.filter((_, i) => i !== e.currentTarget.dataset.index) }); },
  onSaveAll() {
    let list = [...this.data.addedList];
    if (this.data.name && this.data.amount) list.push({ id: Date.now(), name: this.data.name, amount: parseFloat(this.data.amount), remark: this.data.remark, direction: this.data.direction });
    if (list.length === 0) { wx.showToast({ title: '请输入姓名和金额', icon: 'none' }); return; }
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    const promises = list.map(item => db.collection('records').add({
      data: { _openid: openid, book_id: this.data.selectedBook ? this.data.selectedBook._id : '', name: item.name, amount: item.amount, direction: item.direction, note: item.remark || '', date: new Date().toISOString().split('T')[0], created_at: new Date() }
    }));
    Promise.all(promises).then(() => {
      wx.showToast({ title: `已保存${list.length}条记录`, icon: 'none' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    }).catch(() => { wx.showToast({ title: '保存失败', icon: 'none' }); });
  },
  navigateBack() { wx.navigateBack(); }
});