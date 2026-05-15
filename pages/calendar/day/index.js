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
      const db = wx.cloud.database();
      const res = await db.collection('events').where({ event_date: date }).get();
      const events = res.data;
      for (let i = 0; i < events.length; i++) {
        try {
          const giftRes = await db.collection('records').where({ name: events[i].name }).count();
          events[i].giftCount = giftRes.total;
          events[i].giveCount = 0;
        } catch(e) {}
      }
      this.setData({ events });
    } catch (err) {
      console.error('loadEvents fail:', err);
    }
  },
  viewGift(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
  },
  addEvent() {
    const pages = getCurrentPages();
    const prevPage = pages[pages.length - 2];
    if (prevPage && prevPage.setData) {
      prevPage.setData({ showAddModal: true, eventDate: this.data.dateStr });
    }
    wx.navigateBack();
  }
});