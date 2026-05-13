const api = require('../../../utils/api.js');

Page({
  data: {
    books: [],
    selectedBook: null,
    photos: [],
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
  onTakePhoto() {
    const newPhoto = { id: Date.now(), placeholder: true };
    const photos = [...this.data.photos, newPhoto];
    this.setData({ photos });
  },
  onChooseAlbum() {
    wx.chooseImage({
      count: 9,
      sourceType: ['album'],
      success: (res) => {
        const newPhotos = res.tempFilePaths.map(path => ({ id: Date.now() + Math.random(), path }));
        this.setData({ photos: [...this.data.photos, ...newPhotos] });
      }
    });
  },
  onRemovePhoto(e) {
    const index = e.currentTarget.dataset.index;
    const photos = this.data.photos.filter((_, i) => i !== index);
    this.setData({ photos });
  },
  onStartOcr() {
    if (this.data.photos.length === 0) {
      wx.showToast({ title: '请先拍照', icon: 'none' });
      return;
    }
    const app = getApp();
    app.globalData.ocrPhotos = this.data.photos;
    app.globalData.ocrResults = this.generateMockResults();
    wx.navigateTo({ url: '/pages/record/ocr-result/index' });
  },
  generateMockResults() {
    const names = ['张三', '李四', '王五', '赵六', '孙七', '周八', '吴九', '郑十'];
    const amounts = [200, 300, 500, 600, 800, 1000];
    const results = [];
    for (let i = 0; i < 8; i++) {
      results.push({
        id: Date.now() + i,
        name: names[i],
        amount: amounts[Math.floor(Math.random() * amounts.length)]
      });
    }
    return results;
  },
  navigateBack() {
    wx.navigateBack();
  }
});