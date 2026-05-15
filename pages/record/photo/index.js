Page({
  data: {
    books: [],
    selectedBook: null,
    photos: [],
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
  toggleBookPicker() { this.setData({ showBookPicker: !this.data.showBookPicker }); },
  selectBook(e) { this.setData({ selectedBook: e.currentTarget.dataset.book, showBookPicker: false }); },
  onTakePhoto() { this.setData({ photos: [...this.data.photos, { id: Date.now(), placeholder: true }] }); },
  onChooseAlbum() {
    wx.chooseImage({ count: 9, sourceType: ['album'], success: (res) => {
      const newPhotos = res.tempFilePaths.map(path => ({ id: Date.now() + Math.random(), path }));
      this.setData({ photos: [...this.data.photos, ...newPhotos] });
    }});
  },
  onRemovePhoto(e) { this.setData({ photos: this.data.photos.filter((_, i) => i !== e.currentTarget.dataset.index) }); },
  onStartOcr() {
    if (this.data.photos.length === 0) { wx.showToast({ title: '请先拍照', icon: 'none' }); return; }
    const app = getApp();
    app.globalData.ocrPhotos = this.data.photos;
    app.globalData.ocrResults = this.generateMockResults();
    wx.navigateTo({ url: '/pages/record/ocr-result/index' });
  },
  generateMockResults() {
    const names = ['张三', '李四', '王五', '赵六', '孙七', '周八', '吴九', '郑十'];
    const amounts = [200, 300, 500, 600, 800, 1000];
    return Array.from({ length: 8 }, (_, i) => ({ id: Date.now() + i, name: names[i], amount: amounts[Math.floor(Math.random() * amounts.length)] }));
  },
  navigateBack() { wx.navigateBack(); }
});