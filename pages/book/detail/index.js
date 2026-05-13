const api = require('../../../utils/api.js');

Page({
  data: {
    book: null,
    records: [],
    searchValue: '',
    showEditModal: false,
    editRecord: null,
    bookRecords: [],
    showMoreModal: false,
    showEntrySheet: false
  },
  onLoad(options) {
    const id = parseInt(options.id || 1);
    this.setData({ bookId: id });
    this.loadBookDetail(id);
  },
  loadBookDetail(id) {
    api.getBookDetail(id).then(res => {
      this.setData({
        book: res.book,
        records: res.records,
        bookRecords: res.records
      });
      this.updateStats();
    }).catch(err => {
      wx.showToast({ title: '加载失败', icon: 'none' });
      setTimeout(() => wx.navigateBack(), 1000);
    });
  },
  onSearchInput(e) {
    this.setData({ searchValue: e.detail.value });
    this.filterRecords(e.detail.value);
  },
  filterRecords(keyword) {
    if (keyword) {
      const filtered = this.data.bookRecords.filter(r => r.name.includes(keyword));
      this.setData({ records: filtered });
    } else {
      this.setData({ records: this.data.bookRecords });
    }
  },
  onRecordTap(e) {
    const record = e.currentTarget.dataset.record;
    this.setData({ editRecord: { ...record }, showEditModal: true });
  },
  onEditName(e) {
    this.setData({ 'editRecord.name': e.detail.value });
  },
  onEditAmount(e) {
    this.setData({ 'editRecord.amount': e.detail.value });
  },
  onEditRemark(e) {
    this.setData({ 'editRecord.remark': e.detail.value });
  },
  onSaveRecord() {
    const { editRecord, records, bookRecords } = this.data;
    if (!editRecord) return;

    api.updateRecord({
      id: editRecord.id,
      name: editRecord.name,
      amount: editRecord.amount,
      remark: editRecord.remark
    }).then(() => {
      const newRecords = records.map(r => r.id === editRecord.id ? editRecord : r);
      const newBookRecords = bookRecords.map(r => r.id === editRecord.id ? editRecord : r);
      this.setData({ records: newRecords, bookRecords: newBookRecords });
      this.updateStats();
      this.closeEditModal();
      wx.showToast({ title: '已保存', icon: 'none' });
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },
  onDeleteCurrentRecord() {
    const { editRecord } = this.data;
    if (!editRecord) return;

    wx.showModal({
      title: '确认删除',
      content: '删除' + editRecord.name + ' ¥' + editRecord.amount + '的记录？删除后无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteRecord(editRecord.id).then(() => {
            const records = this.data.records.filter(r => r.id !== editRecord.id);
            const bookRecords = this.data.bookRecords.filter(r => r.id !== editRecord.id);
            this.setData({ records, bookRecords });
            this.updateStats();
            this.closeEditModal();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  onMoreTap() {
    this.setData({ showMoreModal: true });
  },
  closeMoreModal() {
    this.setData({ showMoreModal: false });
  },
  onExport() {
    this.closeMoreModal();
    wx.showToast({ title: '导出功能开发中', icon: 'none' });
  },
  onEditBook() {
    this.closeMoreModal();
    wx.showToast({ title: '修改功能开发中', icon: 'none' });
  },
  onDeleteBook() {
    const { book, bookRecords } = this.data;
    if (!book) return;

    wx.showModal({
      title: '确认删除',
      content: '确认删除「' + book.title + '」？该簿下所有' + bookRecords.length + '条记录将被永久删除，无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteBook(this.data.bookId).then(() => {
            wx.showToast({ title: '已删除', icon: 'none' });
            setTimeout(() => {
              wx.navigateBack();
            }, 1000);
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  updateStats() {
    const book = this.data.book;
    if (!book) return;
    const bookRecords = this.data.bookRecords;
    const total = bookRecords.reduce((sum, r) => sum + r.amount, 0);
    this.setData({
      book: { ...book, total, count: bookRecords.length }
    });
  },
  closeEditModal() {
    this.setData({ showEditModal: false, editRecord: null });
  },
  onAddRecord() {
    this.setData({ showEntrySheet: true });
  },
  closeEntrySheet() {
    this.setData({ showEntrySheet: false });
  },
  goPhotoEntry() {
    this.closeEntrySheet();
    const bookId = this.data.bookId;
    wx.navigateTo({ url: '/pages/record/photo/index?bookId=' + bookId });
  },
  goManualEntry() {
    this.closeEntrySheet();
    const bookId = this.data.bookId;
    wx.navigateTo({ url: '/pages/record/manual/index?bookId=' + bookId });
  },
  goVoiceEntry() {
    this.closeEntrySheet();
    const bookId = this.data.bookId;
    wx.navigateTo({ url: '/pages/record/voice/index?bookId=' + bookId });
  }
});