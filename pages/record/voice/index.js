const api = require('../../../utils/api.js');

Page({
  data: {
    books: [],
    selectedBook: null,
    isRecording: false,
    voiceResults: [],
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
  toggleBookPicker() {
    this.setData({ showBookPicker: !this.data.showBookPicker });
  },
  selectBook(e) {
    const book = e.currentTarget.dataset.book;
    this.setData({ selectedBook: book, showBookPicker: false });
  },
  onRecordStart() {
    this.setData({ isRecording: true });
    setTimeout(() => {
      this.onRecordEnd();
    }, 3000);
  },
  onRecordEnd() {
    this.setData({ isRecording: false });
    const mockResults = [
      { id: 1, name: '张三', amount: 500 },
      { id: 2, name: '李四', amount: 300 },
      { id: 3, name: '王五', amount: 800 }
    ];
    this.setData({ voiceResults: mockResults });
  },
  onManualSupplement() {
    wx.navigateTo({ url: '/pages/record/manual/index' });
  },
  onSave() {
    if (this.data.voiceResults.length === 0) {
      wx.showToast({ title: '请先语音录入', icon: 'none' });
      return;
    }
    wx.showToast({ title: `已保存${this.data.voiceResults.length}条记录`, icon: 'none' });
    setTimeout(() => {
      wx.navigateBack();
    }, 2000);
  },
  navigateBack() {
    wx.navigateBack();
  }
});