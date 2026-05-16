const api = require('../../../utils/api.js')

Page({
  data: {
    book: null,
    records: [],
    searchValue: '',
    showEditModal: false,
    editRecord: null,
    bookRecords: [],
    showMoreModal: false,
    showEntrySheet: false,
    showEditBookModal: false,
    editBookName: '',
    sortKey: 'date',
    sortOrder: 'desc',
    bookId: ''
  },
  onLoad(options) {
    const id = options.id;
    this.setData({ bookId: id });
    this.loadBookDetail(id);
  },
  onShow() {
    if (this.data.bookId) {
      this.loadBookDetail(this.data.bookId);
    }
  },
  loadBookDetail(id) {
    api.getBookDetail(id).then(res => {
      if (res.code === 0 && res.data) {
        const book = res.data.book || res.data
        const records = (res.data.records || []).map(r => ({ ...r, id: r._id, remark: r.note || '', dateStr: r.date ? r.date.substring(5) : '' }))
        this.setData({ book: { ...book, id: book._id, title: book.name }, records, bookRecords: records })
        this.updateStats()
      } else {
        wx.showToast({ title: '加载失败', icon: 'none' })
        setTimeout(() => wx.navigateBack(), 1000)
      }
    }).catch(err => {
      console.error('loadBookDetail error:', err)
      wx.showToast({ title: '加载失败', icon: 'none' })
      setTimeout(() => wx.navigateBack(), 1000)
    })
  },
  onSortTap(e) {
    const key = e.currentTarget.dataset.key;
    const { sortKey, sortOrder } = this.data;
    let newOrder = 'desc';
    if (sortKey === key && sortOrder === 'desc') {
      newOrder = 'asc';
    }
    this.setData({ sortKey: key, sortOrder: newOrder });
    this.applySort(key, newOrder);
  },
  applySort(key, order) {
    const records = [...this.data.bookRecords];
    records.sort((a, b) => {
      let valA = a[key];
      let valB = b[key];
      if (key === 'date') {
        valA = a.date || '';
        valB = b.date || '';
      }
      if (order === 'asc') {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });
    this.setData({ records });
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
  onEditName(e) { this.setData({ 'editRecord.name': e.detail.value }); },
  onEditAmount(e) { this.setData({ 'editRecord.amount': e.detail.value }); },
  onEditRemark(e) { this.setData({ 'editRecord.remark': e.detail.value }); },
  onSaveRecord() {
    const { editRecord } = this.data;
    if (!editRecord) return;
    api.updateRecord({ id: editRecord.id, name: editRecord.name, amount: parseFloat(editRecord.amount), note: editRecord.remark }).then(() => {
      const newRecords = this.data.records.map(r => r.id === editRecord.id ? { ...editRecord, id: editRecord.id } : r);
      const newBookRecords = this.data.bookRecords.map(r => r.id === editRecord.id ? { ...editRecord, id: editRecord.id } : r);
      this.setData({ records: newRecords, bookRecords: newBookRecords });
      this.updateStats();
      this.closeEditModal();
      wx.showToast({ title: '已保存', icon: 'none' });
    }).catch(() => { wx.showToast({ title: '保存失败', icon: 'none' }); });
  },
  onDeleteCurrentRecord() {
    const { editRecord } = this.data;
    if (!editRecord) return;
    console.error('[book-detail] onDeleteCurrentRecord editRecord.id:', editRecord.id);
    wx.showModal({
      title: '确认删除',
      content: '删除' + editRecord.name + ' ¥' + editRecord.amount + '的记录？删除后无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteRecord(editRecord.id, this.data.bookId).then(res => {
            console.error('[book-detail] deleteRecord res:', JSON.stringify(res));
            const records = this.data.records.filter(r => r.id !== editRecord.id);
            const bookRecords = this.data.bookRecords.filter(r => r.id !== editRecord.id);
            this.setData({ records, bookRecords });
            this.updateStats();
            this.closeEditModal();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(err => {
            console.error('[book-detail] deleteRecord err:', JSON.stringify(err));
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  onMoreTap() { this.setData({ showMoreModal: true }); },
  closeMoreModal() { this.setData({ showMoreModal: false }); },
  onEditBook() {
    const { book } = this.data;
    if (!book) return;
    this.setData({ editBookName: book.title, showEditBookModal: true, showMoreModal: false });
  },
  onEditBookName(e) { this.setData({ editBookName: e.detail.value }); },
  closeEditBookModal() { this.setData({ showEditBookModal: false }); },
  onSaveBook() {
    const { bookId, editBookName } = this.data;
    if (!editBookName || !editBookName.trim()) {
      wx.showToast({ title: '请输入名称', icon: 'none' });
      return;
    }
    api.updateBook({ id: bookId, name: editBookName.trim() }).then(() => {
      this.setData({ 'book.title': editBookName.trim(), showEditBookModal: false });
      wx.showToast({ title: '已保存', icon: 'none' });
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },
  onDeleteBook() {
    const { book, bookRecords } = this.data;
    if (!book) return;
    this.setData({ showMoreModal: false });
    wx.showModal({
      title: '确认删除',
      content: '确认删除「' + book.title + '」？该簿下所有' + bookRecords.length + '条记录将被永久删除，无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteBook(this.data.bookId).then(res => {
            console.error('[book-detail] deleteBook res:', JSON.stringify(res));
            wx.showToast({ title: '已删除', icon: 'none' });
            setTimeout(() => {
              wx.switchTab({ url: '/pages/index/index/index' });
            }, 1000);
          }).catch(err => {
            console.error('[book-detail] deleteBook err:', JSON.stringify(err));
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  updateStats() {
    const book = this.data.book;
    const bookRecords = this.data.bookRecords;
    if (!book) return;
    const total = bookRecords.reduce((sum, r) => sum + r.amount, 0);
    this.setData({ book: { ...book, total, count: bookRecords.length } });
  },
  closeEditModal() { this.setData({ showEditModal: false, editRecord: null }); },
  onAddRecord() { this.setData({ showEntrySheet: true }); },
  closeEntrySheet() { this.setData({ showEntrySheet: false }); },
  goPhotoEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/photo/index?bookId=' + this.data.bookId }); },
  goManualEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/manual/index?bookId=' + this.data.bookId }); },
  goVoiceEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/voice/index?bookId=' + this.data.bookId }); },
  noop() {}
});