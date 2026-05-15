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
    this.loadData();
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
  },
  checkMembership() {
    const db = wx.cloud.database();
    const _ = db.command;
    const openid = getApp().globalData.openid || '';
    db.collection('memberships').where({ _openid: openid, is_active: true }).orderBy('end_date', 'desc').limit(1).get().then(res => {
      if (res.data && res.data.length > 0) {
        const membership = res.data[0];
        const now = new Date();
        const endDate = new Date(membership.end_date);
        const isActive = endDate > now;
        const daysLeft = isActive ? Math.ceil((endDate - now) / (24 * 60 * 60 * 1000)) : 0;
        this.setData({
          showExpiredMask: !isActive,
          memberStatus: isActive ? 'active' : 'expired',
          trialDays: daysLeft
        });
      } else {
        this.setData({ showExpiredMask: false, memberStatus: 'none', trialDays: 0 });
      }
    }).catch(() => {});
  },
  loadData() {
    const db = wx.cloud.database();
    const _ = db.command;
    const openid = getApp().globalData.openid || '';

    db.collection('books').where({ _openid: openid }).get().then(res => {
      const books = (res.data || []).map(book => {
        const isGiveBook = book.type === '随礼';
        return {
          id: book._id,
          title: book.name,
          type: book.type || 'other',
          date: book.date || '',
          count: book.record_count || 0,
          total: isGiveBook ? (book.give_total || 0) : (book.receive_total || 0),
          isGive: isGiveBook
        };
      });
      const receiveBooks = books.filter(b => !b.isGive);
      this.setData({ books, receiveBooks });
    }).catch(err => console.error('books err', err));

    db.collection('events').where({ _openid: openid }).orderBy('event_date', 'desc').get().then(res => {
      const calendars = (res.data || []).map(event => {
        const dateObj = new Date(event.event_date);
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
        return {
          id: event._id,
          name: event.name,
          type: event.event_type || 'other',
          date: event.event_date,
          location: event.location || '',
          dateStr
        };
      });
      this.setData({ calendars });
    }).catch(err => console.error('events err', err));

    db.collection('records').where({ _openid: openid }).get().then(res => {
      const records = res.data || [];
      const receive = records.filter(r => r.direction === 'receive').reduce((s, r) => s + r.amount, 0);
      const giveRecords = records.filter(r => r.direction === 'give');
      const give = giveRecords.reduce((s, r) => s + r.amount, 0);
      this.setData({
        receiveTotal: receive, giveTotal: give, balance: give - receive,
        giftCount: giveRecords.length, giftTotal: give
      });
    }).catch(err => console.error('records err', err));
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
          const db = wx.cloud.database();
          db.collection('records').where({ book_id: id }).get().then(records => {
            const batch = db.batch();
            records.data.forEach(r => batch.remove(db.collection('records').doc(r._id)));
            batch.remove(db.collection('books').doc(id)).commit().then(() => {
              this.loadData();
              wx.showToast({ title: '已删除', icon: 'none' });
            }).catch(() => {
              wx.showToast({ title: '删除失败', icon: 'none' });
            });
          });
        }
      }
    });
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
  goToBanquetDetail(e) {
    const name = e.currentTarget.dataset.name;
    const date = e.currentTarget.dataset.date;
    wx.navigateTo({ url: '/pages/calendar/day/index?date=' + date });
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
    const db = wx.cloud.database();
    const openid = getApp().globalData.openid;
    if (!openid) { wx.showToast({ title: '用户未登录', icon: 'none' }); return; }
    wx.showModal({
      title: '新建簿',
      editable: true,
      placeholderText: '输入簿名，如：结婚簿',
      success: (modalRes) => {
        if (modalRes.confirm && modalRes.content) {
          db.collection('books').add({
            data: {
              _openid: openid,
              name: modalRes.content,
              type: 'other',
              date: '',
              record_count: 0,
              receive_total: 0,
              give_total: 0,
              created_at: new Date()
            }
          }).then(res => {
            console.log('book created:', res);
            wx.showToast({ title: '已创建：' + modalRes.content, icon: 'none' });
            this.loadData();
          }).catch(err => {
            console.error('create book error:', err);
            wx.showToast({ title: '创建失败', icon: 'none' });
          });
        }
      }
    });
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