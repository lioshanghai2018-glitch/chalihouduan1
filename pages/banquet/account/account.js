Page({
  data: {
    eventName: '', eventDate: '', eventLocation: '', type: 'xi', typeName: '囍',
    totalExpense: 0, expenseList: [], showModal: false,
    inputAmount: '', inputRemark: '', selectedCategory: 'hotel',
    categories: [
      { key: 'hotel', name: '酒店/场地' },
      { key: 'tobacco', name: '烟酒' },
      { key: 'planning', name: '婚庆/策划' },
      { key: 'food', name: '菜品/厨师' },
      { key: 'photo', name: '摄影/摄像' },
      { key: 'favor', name: '伴手礼' },
      { key: 'other', name: '其他' }
    ]
  },
  onLoad(options) {
    this.setData({
      eventName: '王芳和李明婚礼', eventDate: '2026-05-20',
      eventLocation: '香格里拉大酒店', type: 'xi', typeName: '囍',
      expenseList: [
        { category: '酒店/场地', amount: 3000, color: '#2C3E50' },
        { category: '烟酒', amount: 1500, color: '#D4A853' },
        { category: '婚庆/策划', amount: 2000, color: '#C0392B' },
        { category: '菜品/厨师', amount: 1200, color: '#27AE60' },
        { category: '摄影/摄像', amount: 500, color: '#3498DB' },
        { category: '伴手礼', amount: 300, color: '#9B59B6' },
        { category: '其他', amount: 0, color: '#999999' }
      ]
    });
    this.calcTotal();
  },
  calcTotal() {
    const total = this.data.expenseList.reduce((s, i) => s + (i.amount || 0), 0);
    this.setData({ totalExpense: total });
  },
  showAddExpense() { this.setData({ showModal: true }); },
  hideAddExpense() { this.setData({ showModal: false, inputAmount: '', selectedCategory: 'hotel' }); },
  onAmountInput(e) { this.setData({ inputAmount: e.detail.value }); },
  onRemarkInput(e) { this.setData({ inputRemark: e.detail.value }); },
  selectCategory(e) { this.setData({ selectedCategory: e.currentTarget.dataset.key }); },
  editExpense(e) {
    const item = this.data.expenseList[e.currentTarget.dataset.index];
    const cat = this.data.categories.find(c => c.name === item.category);
    this.setData({ showModal: true, selectedCategory: cat ? cat.key : 'other', inputAmount: item.amount > 0 ? String(item.amount) : '' });
  },
  confirmAdd() {
    const { inputAmount, selectedCategory, categories, expenseList } = this.data;
    if (!inputAmount || Number(inputAmount) <= 0) { wx.showToast({ title: 'input amount', icon: 'none' }); return; }
    const cat = categories.find(c => c.key === selectedCategory);
    const idx = expenseList.findIndex(e => e.category === cat.name);
    if (idx >= 0) expenseList[idx].amount = Number(inputAmount);
    this.setData({ expenseList, showModal: false, inputAmount: '', selectedCategory: 'hotel' });
    this.calcTotal();
  }
});