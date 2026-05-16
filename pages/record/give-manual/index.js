const api = require('../../../utils/api.js')

Page({
  data: {
    name: '',
    amount: '',
    remark: '',
    addedList: []
  },
  onLoad() {
  },
  onNameInput(e) { this.setData({ name: e.detail.value }); },
  onAmountInput(e) { this.setData({ amount: e.detail.value }); },
  onQuickAmount(e) { this.setData({ amount: e.currentTarget.dataset.amount }); },
  onRemarkInput(e) { this.setData({ remark: e.detail.value }); },
  onQuickRemark(e) { this.setData({ remark: e.currentTarget.dataset.remark }); },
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
    const savePromises = list.map(item => api.createRecord({
      name: item.name,
      amount: item.amount,
      direction: 'give',
      note: item.remark || '',
      book_id: ''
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