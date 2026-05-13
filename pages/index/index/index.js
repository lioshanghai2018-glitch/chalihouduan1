const mock = require('../../../utils/mock.js');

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
    const membership = wx.getStorageSync('membership');
    const today = new Date().toISOString().split('T')[0];
    let showExpiredMask = false;
    let memberStatus = '';
    let trialDays = 0;

    if (!membership || !membership.expireDate) {
      memberStatus = 'none';
    } else if (membership.level === 'vip') {
      if (membership.expireDate < today) {
        memberStatus = 'expired';
        showExpiredMask = true;
      } else {
        memberStatus = 'active';
      }
    } else if (membership.planType === '新用户体验') {
      const expireDate = new Date(membership.expireDate);
      const now = new Date();
      trialDays = Math.ceil((expireDate - now) / (1000 * 60 * 60 * 24));
      if (trialDays <= 0) {
        memberStatus = 'expired';
        showExpiredMask = true;
      } else {
        memberStatus = 'trial';
      }
    } else {
      memberStatus = 'expired';
      showExpiredMask = true;
    }

    this.setData({ showExpiredMask, memberStatus, trialDays });
  },
  loadData() {
    const bookList = mock.books.map(book => {
      const bookRecords = mock.records.filter(r => r.bookId === book.id);
      return {
        ...book,
        count: bookRecords.length,
        total: bookRecords.reduce((sum, r) => sum + r.amount, 0)
      };
    });

    // 处理宴席的人情差额摘要
    const calendarsWithBalance = mock.calendars.map(banquet => {
      const dateObj = new Date(banquet.date);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];

      const records = mock.records.filter(r => r.banquetId === banquet.id);
      let inTotal = 0;
      let outTotal = 0;
      let lastRecord = null;

      records.forEach(r => {
        if (r.direction === 'in') inTotal += r.amount;
        else outTotal += r.amount;
        if (!lastRecord || new Date(r.date) > new Date(lastRecord.date)) {
          lastRecord = r;
        }
      });

      const balance = outTotal - inTotal;
      let balanceText = '';
      let balanceType = '';

      if (balance > 0) {
        balanceText = '你多出了 ¥' + balance;
        balanceType = 'positive';
      } else if (balance < 0) {
        balanceText = '你少出了 ¥' + (-balance);
        balanceType = 'negative';
      } else if (lastRecord) {
        balanceText = '上次随 ¥' + lastRecord.amount;
        balanceType = 'neutral';
      } else {
        balanceText = '暂无记录';
        balanceType = 'neutral';
      }

      return { ...banquet, dateStr, balanceText, balanceType, balance };
    });

    this.setData({
      books: bookList,
      calendars: calendarsWithBalance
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
          const books = this.data.books.filter(b => b.id !== id);
          this.setData({ books });
          wx.showToast({ title: '已删除', icon: 'none' });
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
    const membership = wx.getStorageSync('membership') || {};
    const isVip = membership.level === 'vip' && membership.planType !== '新用户体验';

    if (!isVip && this.data.books.length >= 3) {
      wx.showModal({
        title: '簿册已满',
        content: '免费用户最多3本簿册，开通会员可无限创建',
        confirmText: '开通会员',
        cancelText: '再想想',
        success: (res) => {
          if (res.confirm) {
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
      success(res) {
        if (res.confirm && res.content) {
          wx.showToast({ title: '已创建：' + res.content, icon: 'none' });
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
    return mock.typeMap[type] || type;
  },
  onShowBanquet(e) {
    const id = e.currentTarget.dataset.id;
    const banquet = this.data.calendars.find(b => b.id === id);
    if (banquet) {
      const records = mock.records.filter(r => r.banquetId === id).map(r => ({
        ...r,
        dateStr: r.date.substring(5)
      }));
      let inTotal = 0;
      let outTotal = 0;
      records.forEach(r => {
        if (r.direction === 'in') inTotal += r.amount;
        else outTotal += r.amount;
      });
      const balance = outTotal - inTotal;
      this.setData({
        currentBanquet: { ...banquet, records, balance },
        showBottomSheet: true
      });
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
          const calendars = this.data.calendars.filter(b => b.id !== id);
          this.setData({ calendars });
          this.closeBottomSheet();
          wx.showToast({ title: '已删除', icon: 'none' });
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