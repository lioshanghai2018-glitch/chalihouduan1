Page({
  data: {
    book: null,
    records: [],
    searchValue: '',
    showEditModal: false,
    editRecord: null,
    bookRecords: [],
    showMoreModal: false
  },
  onLoad(options) {
    const id = options.id;
    this.setData({ bookId: id });
    this.loadBookDetail(id);
  },
  loadBookDetail(id) {
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;

    db.collection('books').doc(id).get().then(res => {
      const book = res.data;
      if (!book || book._openid !== openid) {
        wx.showToast({ title: '加载失败', icon: 'none' });
        setTimeout(() => wx.navigateBack(), 1000);
        return;
      }
      this.setData({ book: { ...book, id: book._id, title: book.name } });

      db.collection('records').where({ book_id: id }).orderBy('date', 'desc').get().then(recordsRes => {
        const records = (recordsRes.data || []).map(r => ({ ...r, id: r._id, dateStr: r.date ? r.date.substring(5) : '' }));
        this.setData({ records, bookRecords: records });
        this.updateStats();
      });
    }).catch(err => {
      console.error('loadBookDetail error:', err);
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
  onEditName(e) { this.setData({ 'editRecord.name': e.detail.value }); },
  onEditAmount(e) { this.setData({ 'editRecord.amount': e.detail.value }); },
  onEditRemark(e) { this.setData({ 'editRecord.remark': e.detail.value }); },
  onSaveRecord() {
    const { editRecord } = this.data;
    if (!editRecord) return;
    const db = wx.cloud.database();
    db.collection('records').doc(editRecord.id).update({ data: { name: editRecord.name, amount: parseFloat(editRecord.amount), note: editRecord.remark } }).then(() => {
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
    wx.showModal({
      title: '确认删除',
      content: '删除' + editRecord.name + ' ¥' + editRecord.amount + '的记录？删除后无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          const db = wx.cloud.database();
          db.collection('records').doc(editRecord.id).remove().then(() => {
            const records = this.data.records.filter(r => r.id !== editRecord.id);
            const bookRecords = this.data.bookRecords.filter(r => r.id !== editRecord.id);
            this.setData({ records, bookRecords });
            this.updateStats();
            this.closeEditModal();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => { wx.showToast({ title: '删除失败', icon: 'none' }); });
        }
      }
    });
  },
  onMoreTap() { this.setData({ showMoreModal: true }); },
  closeMoreModal() { this.setData({ showMoreModal: false }); },
  onExport() { this.closeMoreModal(); wx.showToast({ title: '导出功能开发中', icon: 'none' }); },
  onEditBook() { this.closeMoreModal(); wx.showToast({ title: '修改功能开发中', icon: 'none' }); },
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
          const db = wx.cloud.database();
          const batch = db.batch();
          bookRecords.forEach(r => batch.remove(db.collection('records').doc(r.id)));
          batch.remove(db.collection('books').doc(this.data.bookId)).commit().then(() => {
            wx.showToast({ title: '已删除', icon: 'none' });
            setTimeout(() => wx.navigateBack(), 1000);
          }).catch(() => { wx.showToast({ title: '删除失败', icon: 'none' }); });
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
  onAddRecord() { wx.navigateTo({ url: '/pages/record/manual/index?bookId=' + this.data.bookId }); }
});