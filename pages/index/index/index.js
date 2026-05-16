Page({
  data: {
    books: [],
    receiveBooks: [],
    calendars: [],
    searchValue: '',
    showActionSheet: false,
    showVoicePanel: false,
    showExpiredMask: false,
    memberStatus: '',
    trialDays: 0,
    giftCount: 0,
    giftTotal: 0
  },
  onLoad() {
    this.initAndLoad();
  },
  initAndLoad() {
    const app = getApp();
    if (!app.globalData.openid) {
      app.getLogin().then(() => this.loadData()).catch(() => this.loadData());
    } else {
      this.loadData();
    }
  },
  onShow() {
    const app = getApp();
    if (app.globalData.needPassword && !app.globalData.isUnlocked) {
      wx.redirectTo({ url: '/pages/user/lock/index' });
      return;
    }
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.checkMembership();
    this.loadData();
  },
  checkMembership() {
    const api = require('../../../utils/api.js')
    api.getMembershipStatus().then(res => {
      if (res.code === 0 && res.data) {
        const m = res.data
        if (m.status === 'active') {
          this.setData({ showExpiredMask: false, memberStatus: 'active', trialDays: m.days_left || 0 })
        } else {
          this.setData({ showExpiredMask: true, memberStatus: m.status || 'expired', trialDays: 0 })
        }
      }
    }).catch(() => {})
  },
  loadData() {
    const app = getApp()
    const api = require('../../../utils/api.js')

    api.getBookList().then(res => {
      const books = ((res.data || [])).map(book => {
        const isGiveBook = book.type === '随礼'
        return {
          id: book._id,
          title: book.name,
          type: book.type || 'other',
          date: book.date || '',
          count: book.record_count || 0,
          total: isGiveBook ? (book.give_total || 0) : (book.receive_total || 0),
          isGive: isGiveBook
        }
      })
      const receiveBooks = books.filter(b => !b.isGive)
      this.setData({ books, receiveBooks })
    }).catch(err => console.error('books err', err))

    api.getUpcoming().then(res => {
      const events = res.data || []
      const calendars = events.map(event => {
        const dateObj = new Date(event.event_date)
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
        const dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()]
        return {
          id: event._id,
          name: event.name,
          type: event.event_type || 'other',
          date: event.event_date,
          location: event.location || '',
          dateStr
        }
      })
      this.setData({ calendars })
    }).catch(err => console.error('events err', err))

    api.listRecords().then(res => {
      const records = res.data || []
      const receive = records.filter(r => r.direction === 'receive').reduce((s, r) => s + r.amount, 0)
      const giveRecords = records.filter(r => r.direction === 'give')
      const give = giveRecords.reduce((s, r) => s + r.amount, 0)
      app.globalData.giftTotal = give
      app.globalData.giftCount = giveRecords.length
      app.globalData.receiveTotal = receive
      app.globalData.receiveCount = records.filter(r => r.direction === 'receive').length
      this.setData({
        receiveTotal: receive, giveTotal: give, balance: give - receive,
        giftCount: giveRecords.length, giftTotal: give
      })
    }).catch(err => console.error('records err', err))
  },
  onSearch(e) {
    const name = (e.detail.value || this.data.searchValue).trim();
    if (name) {
      wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
    }
  },
  onVoiceSearch() {
    this.showVoicePanel();
  },
  goGiftRecord() {
    wx.navigateTo({ url: '/pages/record/gift/index' });
  },
  goMembership() {
    wx.navigateTo({ url: '/pages/user/membership/index' });
  },
  goBookDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: '/pages/book/detail/index?id=' + id });
  },
  goAllBooks() {
    wx.navigateTo({ url: '/pages/book/overview/index' });
  },
  onBookLongPress(e) {
    const { id, title, count } = e.currentTarget.dataset;
    wx.showActionSheet({
      itemList: ['查看详情', '删除簿'],
      itemColor: '#333',
      success: (res) => {
        if (res.tapIndex === 0) {
          wx.navigateTo({ url: '/pages/book/detail/index?id=' + id });
        } else if (res.tapIndex === 1) {
          this.onDeleteBook(id, title, count);
        }
      }
    });
  },
  onDeleteBook(id, title, count) {
    wx.showModal({
      title: '确认删除簿',
      content: '确认删除「' + title + '」？该簿下所有' + count + '条记录将被永久删除，无法恢复',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          const api = require('../../../utils/api.js')
          api.deleteBook(id).then(() => {
            this.loadData()
            wx.showToast({ title: '已删除', icon: 'none' })
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' })
          })
        }
      }
    })
  },
  goCalendar() {
    wx.navigateTo({ url: '/pages/calendar/index/index' });
  },
  goSearchResult(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
  },
  goToSearchResult(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
  },
  goToEventDetail(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/event/detail/index?id=' + id + '&name=' + encodeURIComponent(name) });
  },
  toggleActionSheet() {
    this.setData({ showActionSheet: !this.data.showActionSheet });
  },
  goPhotoRecord() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/record/photo/index' });
  },
  goManualRecord() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/record/manual/index' });
  },
  goInviteCreate() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/invite/create/index' });
  },
  goBanquetLedger() {
    wx.navigateTo({ url: '/pages/banquet/account/account' });
  },
  goAnnualReport() {
    wx.navigateTo({ url: '/pages/bill/annual/index' });
  },
  goNewBook() {
    this.setData({ showActionSheet: false });
    wx.navigateTo({ url: '/pages/book/create/index' });
  },
  showVoicePanel() {
    this.setData({ showVoicePanel: true });
  },
  hideVoicePanel() {
    this.setData({ showVoicePanel: false });
  },
  onManualInput() {
    this.setData({ showVoicePanel: false });
    wx.navigateTo({ url: '/pages/record/manual/index' });
  },
  getTypeName(type) {
    const typeMap = { wedding: '结婚', move: '搬迁', college: '升学', baby: '满月', other: '其他', 囍: '结婚', 庆: '庆祝', 聚: '聚会', 葬: '丧事' };
    return typeMap[type] || type;
  },
  closeExpiredMask() {
    this.setData({ showExpiredMask: false });
  }
});