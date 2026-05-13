const api = require('../../../utils/api.js');

Page({
  data: {
    books: [],
    calendars: [],
    searchValue: '',
    showActionSheet: false,
    showVoicePanel: false,
    showBottomSheet: false,
    currentBanquet: {},
    showExpiredMask: false,
    memberStatus: '',
    trialDays: 0
  },
  onLoad() {
    this.loadData();
  },
  onShow() {
    const app = getApp();
    if (app.globalData.needPassword && !app.globalData.isUnlocked) {
      wx.redirectTo({
        url: '/pages/user/lock/index'
      });
      return;
    }
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
    this.checkMembership();
  },
  checkMembership() {
    api.getMembershipStatus().then(res => {
      let showExpiredMask = false;
      let memberStatus = res.status;
      let trialDays = res.days_left || 0;
      if (res.status === 'expired') {
        showExpiredMask = true;
      }
      this.setData({ showExpiredMask, memberStatus, trialDays });
    }).catch(() => {});
  },
  loadData() {
    Promise.all([api.getBookList(), api.getUpcoming()]).then(([booksRes, eventsRes]) => {
      const books = booksRes.books.map(book => ({
        ...book,
        type: book.event_type,
        date: book.event_date,
        location: book.location
      }));

      const calendars = eventsRes.events.map(event => {
        const dateObj = new Date(event.event_date);
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
        return {
          id: event.id,
          name: event.title,
          type: event.event_type,
          date: event.event_date,
          time: event.event_time,
          location: event.location,
          dateStr
        };
      });

      this.setData({ books, calendars });
    }).catch(err => {
      wx.showToast({ title: '加载失败', icon: 'none' });
    });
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
          api.deleteBook(id).then(() => {
            const books = this.data.books.filter(b => b.id !== id);
            this.setData({ books });
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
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
  goNewBook() {
    this.setData({ showActionSheet: false });
    api.getMembershipStatus().then(res => {
      const isVip = res.status === 'active' && res.plan_type !== 'trial';
      if (!isVip && this.data.books.length >= 3) {
        wx.showModal({
          title: '簿册已满',
          content: '免费用户最多3本簿册，开通会员可无限创建',
          confirmText: '开通会员',
          cancelText: '再想想',
          success: (modalRes) => {
            if (modalRes.confirm) {
              wx.navigateTo({ url: '/pages/user/membership/index' });
            }
          }
        });
        return;
      }
      wx.showModal({
        title: '新建簿',
        editable: true,
        placeholderText: '输入簿名，如：结婚簿',
        success: (modalRes) => {
          if (modalRes.confirm && modalRes.content) {
            api.createBook({ title: modalRes.content, event_type: 'other' }).then(() => {
              wx.showToast({ title: '已创建：' + modalRes.content, icon: 'none' });
              this.loadData();
            }).catch(() => {
              wx.showToast({ title: '创建失败', icon: 'none' });
            });
          }
        }
      });
    }).catch(() => {});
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
    const typeMap = { wedding: '结婚', move: '搬迁', college: '升学', baby: '满月', other: '其他' };
    return typeMap[type] || type;
  },
  onShowBanquet(e) {
    const id = e.currentTarget.dataset.id;
    const banquet = this.data.calendars.find(b => b.id === id);
    if (banquet) {
      // 提取人名（去除宴席类型后缀）
      const name = banquet.name.replace(/(搬迁宴|满月酒|婚宴|寿宴|丧宴|宴席|酒席|升学宴|乔迁宴)$/, '').trim();
      // 用姓名搜索该人所有记录
      api.searchRecord(name).then(res => {
        const records = res.records.map(r => ({
          ...r,
          dateStr: r.record_date ? r.record_date.substring(5) : ''
        }));
        let receiveTotal = 0;
        let giveTotal = 0;
        records.forEach(r => {
          if (r.direction === 'receive') receiveTotal += r.amount;
          else giveTotal += r.amount;
        });
        const balance = giveTotal - receiveTotal;
        this.setData({
          currentBanquet: {
            ...banquet,
            name: name,
            records,
            balance,
            receiveTotal,
            giveTotal,
            date: banquet.date,
            dateStr: banquet.dateStr,
            location: banquet.location
          },
          showBottomSheet: true
        });
      }).catch(() => {});
    }
  },
  onDeleteBanquet() {
    const { id, name } = this.data.currentBanquet;
    wx.showModal({
      title: '确认删除',
      content: '删除「' + name + '」的宴席？',
      confirmText: '删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          api.deleteEvent(id).then(() => {
            const calendars = this.data.calendars.filter(b => b.id !== id);
            this.setData({ calendars });
            this.closeBottomSheet();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  closeBottomSheet() {
    this.setData({ showBottomSheet: false, currentBanquet: {} });
  },
  goToCalendar() {
    this.closeBottomSheet();
    this.goCalendar();
  },
  addReminder() {
    wx.showToast({ title: '提醒功能开发中', icon: 'none' });
  },
  closeExpiredMask() {
    this.setData({ showExpiredMask: false });
  }
});