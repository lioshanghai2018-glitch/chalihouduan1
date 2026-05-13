const api = require('../../../utils/api.js');

Page({
  data: {
    totalIn: 0,
    totalInCount: 0,
    totalOut: 0,
    totalOutCount: 0,
    balance: 0,
    balanceText: '',
    balanceColor: '',
    searchValue: '',
    personList: [],
    filteredList: []
  },
  onLoad() {
    this.loadData();
  },
  loadData() {
    api.getOverview().then(res => {
      console.log('overview API response:', JSON.stringify(res));
      const { people, total_receive, total_give } = res;
      const balance = total_receive - total_give;

      const personList = people.map(p => ({
        name: p.name,
        inAmount: p.receive_total,
        inCount: 0,
        outAmount: p.give_total,
        outCount: 0,
        balance: p.balance
      })).sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));

      const b = Number(balance) || 0;
      const inVal = Number(total_receive) || 0;
      const outVal = Number(total_give) || 0;
      console.log('setting totalIn:', inVal, 'totalOut:', outVal);
      this.setData({
        totalIn: inVal,
        totalInCount: people.length,
        totalOut: outVal,
        totalOutCount: people.length,
        balance: b,
        balanceText: (b >= 0 ? `+¥${b.toLocaleString()}` : `-¥${Math.abs(b).toLocaleString()}`),
        balanceColor: b >= 0 ? '#27AE60' : '#C0392B',
        personList,
        filteredList: personList
      });
      console.log('data after setData:', JSON.stringify(this.data));
    }).catch((err) => {
      console.error('overview API error:', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
  },
  onSearchInput(e) {
    const keyword = e.detail.value.trim();
    if (keyword) {
      const filtered = this.data.personList.filter(p => p.name.includes(keyword));
      this.setData({ searchValue: e.detail.value, filteredList: filtered });
    } else {
      this.setData({ searchValue: '', filteredList: this.data.personList });
    }
  },
  goSearchResult(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
  },
  formatAmount(amount) {
    const n = Number(amount);
    if (isNaN(n)) return '0';
    return n.toLocaleString();
  }
});