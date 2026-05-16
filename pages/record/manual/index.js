const api = require('../../../utils/api.js')

Page({
  data: {
    books: [],
    selectedBook: null,
    name: '',
    amount: '',
    remark: '',
    addedList: [],
    showBookPicker: false
  },
  onLoad(options) {
    this.loadBooks(options.bookId);
  },
  loadBooks(bookId) {
    api.getBookList().then(res => {
      const books = ((res.data || res.books || [])).map(b => ({ id: b._id, title: b.name }));
      let selectedBook = null;
      if (bookId) {
        selectedBook = books.find(b => b.id === bookId) || null;
      }
      if (!selectedBook && books.length > 0) {
        selectedBook = books[0];
      }
      this.setData({ books, selectedBook });
    }).catch(err => {
      console.error('loadBooks error:', err);
    });
  },
  onNameInput(e) { this.setData({ name: e.detail.value }); },
  onAmountInput(e) { this.setData({ amount: e.detail.value }); },
  onQuickAmount(e) { this.setData({ amount: e.currentTarget.dataset.amount }); },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },
  onQuickRemark(e) { this.setData({ remark: e.currentTarget.dataset.remark }); },
  toggleBookPicker() { this.setData({ showBookPicker: !this.data.showBookPicker }); },
  selectBook(e) {
    const book = e.currentTarget.dataset.book;
    this.setData({ selectedBook: book, showBookPicker: false });
  },
  onContinueAdd() {
    const { name, amount, remark, addedList } = this.data;
    if (!name || !amount) { wx.showToast({ title: '请输入姓名和金额', icon: 'none' }); return; }
    const newItem = { id: Date.now(), name, amount: parseFloat(amount), remark };
    this.setData({ addedList: [...addedList, newItem], name: '', amount: '', remark: '' });
  },
  onRemoveItem(e) {
    const index = e.currentTarget.dataset.index;
    this.setData({ addedList: this.data.addedList.filter((_, i) => i !== index) });
  },
  onSaveAll() {
    let list = [...this.data.addedList];
    if (this.data.name && this.data.amount) {
      list.push({ id: Date.now(), name: this.data.name, amount: parseFloat(this.data.amount), remark: this.data.remark });
    }
    if (list.length === 0) { wx.showToast({ title: '请输入姓名和金额', icon: 'none' }); return; }
    const bookId = this.data.selectedBook ? this.data.selectedBook.id : '';
    const savePromises = list.map(item => api.createRecord({
      name: item.name,
      amount: item.amount,
      direction: 'receive',
      note: item.remark || '',
      book_id: bookId
    }));
    Promise.all(savePromises).then(() => {
      wx.showToast({ title: '已保存' + list.length + '条', icon: 'none' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    }).catch(err => {
      console.error('save error:', err);
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },
  navigateBack() { wx.navigateBack(); }
})