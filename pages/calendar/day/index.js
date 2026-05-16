const api = require('../../../utils/api.js')

Page({
  data: {
    events: [],
    dayNum: '',
    monthYear: '',
    weekDay: '',
    dateStr: '',
    year: ''
  },
  onLoad(options) {
    const date = options.date || '';
    if (date) {
      const d = new Date(date);
      const weekDays = ['周日','周一','周二','周三','周四','周五','周六'];
      this.setData({
        dateStr: date,
        dayNum: d.getDate() + '',
        year: d.getFullYear() + '',
        monthYear: (d.getMonth()+1) + '月' + d.getFullYear() + '年',
        weekDay: weekDays[d.getDay()]
      });
      wx.setNavigationBarTitle({ title: (d.getMonth()+1) + '月' + d.getDate() + '日' });
      this.loadEvents(date);
    }
  },
  async loadEvents(date) {
    try {
      const openid = getApp().globalData.openid || '';
      const month = date.substring(0, 7)
      const res = await api.getEventsByMonth(month)
      const allEvents = res.data || []
      const events = allEvents.filter(e => e.event_date === date)
      for (let i = 0; i < events.length; i++) {
        try {
          const recRes = await api.searchRecord(events[i].name)
          const records = recRes.data || []
          events[i].giftCount = records.length
          events[i].giveCount = 0
        } catch(e) {}
      }
      this.setData({ events });
    } catch (err) {
      console.error('loadEvents fail:', err);
    }
  },
  goToEventDetail(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/event/detail/index?id=' + id + '&name=' + encodeURIComponent(name) });
  },
  addEvent() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && prevPage.setData) {
      prevPage.setData({ showAddModal: true, eventDate: this.data.dateStr });
    }
    wx.navigateBack();
  }
})