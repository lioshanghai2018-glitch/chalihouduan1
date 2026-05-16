const api = require('../../../utils/api.js')

Page({
  data: {
    name: '',
    date: '',
    bookType: 'wedding',
    types: [
      { value: 'wedding', label: '结婚', color: '#C0392B' },
      { value: 'move', label: '搬迁', color: '#2980B9' },
      { value: 'baby', label: '满月', color: '#8E44AD' },
      { value: 'birthday', label: '生日', color: '#E67E22' },
      { value: 'other', label: '其他', color: '#7F8C8D' }
    ]
  },
  onLoad() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    this.setData({ date: today });
  },
  onNameInput(e) { this.setData({ name: e.detail.value }); },
  onDateChange(e) { this.setData({ date: e.detail.value }); },
  onTypeSelect(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ bookType: type });
  },
  onConfirm() {
    const { name, date, bookType } = this.data;
    if (!name || !name.trim()) { wx.showToast({ title: '请输入礼簿名称', icon: 'none' }); return; }
    api.createBook({ name: name.trim(), type: bookType, date }).then(res => {
      wx.showToast({ title: '已创建：' + name.trim(), icon: 'none' });
      setTimeout(() => { wx.navigateBack(); }, 1200);
    }).catch(err => {
      console.error('create book error:', err);
      wx.showToast({ title: '创建失败', icon: 'none' });
    });
  },
  navigateBack() { wx.navigateBack(); }
})