const api = require('../../../utils/api.js')

Page({
  data: {
    records: [],
    searchValue: '',
    showEditModal: false,
    editRecord: null,
    bookRecords: [],
    showEntrySheet: false,
    sortKey: 'date',
    sortOrder: 'desc',
    book: { title: '随礼记录', total: 0 }
  },
  onLoad() {
    this.loadData();
  },
  onShow() {
    this.loadData();
  },
  loadData() {
    api.listRecords().then(res => {
      const allRecords = res.data || [];
      const giveRecords = allRecords.filter(r => r.direction === 'give');
      const processed = giveRecords.map(r => ({
        ...r,
        id: r._id,
        dateStr: r.date ? r.date.substring(5) : '',
        remark: r.note || ''
      }));
      this.setData({ bookRecords: processed, records: processed });
      this.updateStats();
    }).catch(err => {
      console.error('loadData error:', err);
    });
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
    wx.showModal({
      title: '确认删除',
      content: '删除' + editRecord.name + ' ¥' + editRecord.amount + '的记录？删除后无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          console.error('[overview] will delete recordId:', editRecord.id);
          api.deleteRecord(editRecord.id, '').then(res => {
            console.error('[overview] deleteRecord res:', JSON.stringify(res));
            this.loadData();
            this.closeEditModal();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => { wx.showToast({ title: '删除失败', icon: 'none' }); });
        }
      }
    });
  },
  updateStats() {
    const bookRecords = this.data.bookRecords;
    const total = bookRecords.reduce((sum, r) => sum + r.amount, 0);
    this.setData({ book: { ...this.data.book, total, count: bookRecords.length } });
  },
  closeEditModal() { this.setData({ showEditModal: false, editRecord: null }); },
  onAddRecord() { this.setData({ showEntrySheet: true }); },
  closeEntrySheet() { this.setData({ showEntrySheet: false }); },
  goPhotoEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/photo/index' }); },
  goManualEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/give-manual/index' }); },
  goVoiceEntry() { this.setData({ showEntrySheet: false }); wx.navigateTo({ url: '/pages/record/voice/index' }); },
  noop() {}
});