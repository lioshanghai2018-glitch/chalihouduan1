const api = require('../../../utils/api.js');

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
  onLoad(options) {
    this.loadBooks(options.bookId);
  },
  loadBooks(bookId) {
    api.getBookList().then(res => {
      const books = res.books;
      let selectedBook = books[0] || null;
      if (bookId) {
        const found = books.find(b => b.id === parseInt(bookId));
        if (found) selectedBook = found;
      }
      this.setData({
        books: books,
        selectedBook: selectedBook
      });
    }).catch(() => {});
  },
  onDirectionChange(e) {
    const direction = e.currentTarget.dataset.direction;
    this.setData({ direction });
  },
  onNameInput(e) {
    this.setData({ name: e.detail.value });
  },
  onAmountInput(e) {
    this.setData({ amount: e.detail.value });
  },
  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },
  toggleBookPicker() {
    this.setData({ showBookPicker: !this.data.showBookPicker });
  },
  selectBook(e) {
    const book = e.currentTarget.dataset.book;
    this.setData({ selectedBook: book, showBookPicker: false });
  },
  onContinueAdd() {
    const { name, amount, remark, direction, addedList, selectedBook } = this.data;
    if (!name || !amount) {
      wx.showToast({ title: '请输入姓名和金额', icon: 'none' });
      return;
    }
    const newItem = {
      id: Date.now(),
      name: name,
      amount: parseFloat(amount),
      remark: remark,
      direction: direction,
      book_id: selectedBook ? selectedBook.id : null
    };
    const newList = [...addedList, newItem];
    this.setData({
      addedList: newList,
      name: '',
      amount: '',
      remark: ''
    });
  },
  onRemoveItem(e) {
    const index = e.currentTarget.dataset.index;
    const addedList = this.data.addedList.filter((_, i) => i !== index);
    this.setData({ addedList });
  },
  onSaveAll() {
    let list = [...this.data.addedList];
    // 如果表单有内容但未添加，自动添加
    if (this.data.name && this.data.amount) {
      list.push({
        id: Date.now(),
        name: this.data.name,
        amount: parseFloat(this.data.amount),
        remark: this.data.remark,
        direction: this.data.direction
      });
    }
    if (list.length === 0) {
      wx.showToast({ title: '请输入姓名和金额', icon: 'none' });
      return;
    }
    // 保存到后端
    const items = list.map(item => ({
      book_id: this.data.selectedBook ? this.data.selectedBook.id : 1,
      name: item.name,
      amount: item.amount,
      direction: item.direction,
      remark: item.remark || '',
      record_date: new Date().toISOString().split('T')[0]
    }));
    api.batchCreate(items).then(() => {
      wx.showToast({ title: `已保存${list.length}条记录`, icon: 'none' });
      setTimeout(() => { wx.navigateBack(); }, 1500);
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },
  navigateBack() {
    wx.navigateBack();
  }
});