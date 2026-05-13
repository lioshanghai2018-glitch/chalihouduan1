const { calendars, typeMap } = require('../../../utils/mock.js');

Page({
  data: {
    currentYear: 2026,
    currentMonth: 5,
    weeks: ['日', '一', '二', '三', '四', '五', '六'],
    days: [],
    banquetList: [],
    showAddModal: false,
    showDetailModal: false,
    detailItem: {},
    addForm: {
      name: '',
      date: '',
      time: '',
      location: ''
    },
    banquetDates: [],
    swipeStartX: 0,
    swipeCurrentX: 0,
    activeSwipeIndex: -1,
    selectedDate: '',
    selectedDateBanquets: []
  },
  onLoad() {
    const app = getApp();
    if (app.globalData.needPassword && !app.globalData.isUnlocked) {
      wx.redirectTo({ url: '/pages/user/lock/index' });
      return;
    }
    const now = new Date();
    this.setData({
      currentYear: now.getFullYear(),
      currentMonth: now.getMonth() + 1
    });
    this.generateCalendar();
    this.processBanquets();
  },
  generateCalendar() {
    const { currentYear, currentMonth } = this.data;
    const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push({ day: '', hasBanquet: false });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const hasBanquet = this.data.banquetDates.includes(dateStr);
      days.push({ day: i, hasBanquet, dateStr });
    }

    this.setData({ days });
  },
  processBanquets() {
    const banquetDates = calendars.map(b => b.date);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const upcomingList = calendars.map(banquet => {
      const banquetDate = new Date(banquet.date);
      const diffDays = Math.ceil((banquetDate - today) / (1000 * 60 * 60 * 24));

      const dateObj = new Date(banquet.date);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      let dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
      if (banquet.time) {
        dateStr += ' ' + banquet.time;
      }

      return { ...banquet, diffDays, dateStr };
    }).filter(b => b.diffDays >= 0 && b.diffDays <= 10);

    this.setData({ banquetDates, banquetList: upcomingList });
  },
  getTypeName(type) {
    return typeMap[type] || type;
  },
  prevMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 1) {
      currentMonth = 12;
      currentYear--;
    } else {
      currentMonth--;
    }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [] });
    this.generateCalendar();
  },
  nextMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 12) {
      currentMonth = 1;
      currentYear++;
    } else {
      currentMonth++;
    }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [] });
    this.generateCalendar();
  },
  onDayTap(e) {
    const dateStr = e.currentTarget.dataset.date;
    if (!dateStr) return;

    const banquetList = calendars.filter(b => b.date === dateStr).map(banquet => {
      const dateObj = new Date(banquet.date);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const dateStr2 = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
      return { ...banquet, dateStr: dateStr2 };
    });
    this.setData({
      selectedDate: dateStr,
      selectedDateBanquets: banquetList
    });
  },
  goSearchResult(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({
      url: '/pages/search/result/index?name=' + encodeURIComponent(name)
    });
  },
  toggleAddModal() {
    this.setData({ showAddModal: !this.data.showAddModal });
  },
  onNameInput(e) {
    const addForm = { ...this.data.addForm, name: e.detail.value };
    this.setData({ addForm });
  },
  onDateChange(e) {
    const addForm = { ...this.data.addForm, date: e.detail.value };
    this.setData({ addForm });
  },
  onTimeChange(e) {
    const addForm = { ...this.data.addForm, time: e.detail.value };
    this.setData({ addForm });
  },
  onLocationInput(e) {
    const addForm = { ...this.data.addForm, location: e.detail.value };
    this.setData({ addForm });
  },
  onAddConfirm() {
    if (!this.data.addForm.name || !this.data.addForm.date) {
      wx.showToast({ title: '请填写姓名和日期', icon: 'none' });
      return;
    }
    wx.showToast({ title: '添加成功', icon: 'none' });
    this.setData({ showAddModal: false, addForm: { name: '', date: '', time: '', location: '' } });
  },
  onSwipeStart(e) {
    this.setData({
      swipeStartX: e.touches[0].clientX,
      activeSwipeIndex: e.currentTarget.dataset.index
    });
    const banquetList = this.data.banquetList.map((item, i) => {
      if (i !== e.currentTarget.dataset.index) {
        item.translateX = 0;
      }
      return item;
    });
    this.setData({ banquetList });
  },
  onSwipeMove(e) {
    const index = e.currentTarget.dataset.index;
    const moveX = e.touches[0].clientX - this.data.swipeStartX;
    const translateX = moveX < 0 ? Math.max(moveX * 2, -160) : 0;
    this.setData({ [`banquetList[${index}].translateX`]: translateX });
  },
  onSwipeEnd(e) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.banquetList[index];
    const translateX = (item.translateX || 0) < -80 ? -160 : 0;
    this.setData({ [`banquetList[${index}].translateX`]: translateX });
  },
  onDeleteFeast(e) {
    const { id, name } = e.currentTarget.dataset;
    wx.showModal({
      title: '确认删除',
      content: '删除「' + name + '」的宴席日程？',
      confirmText: '确认删除',
      confirmColor: '#C0392B',
      success: (res) => {
        if (res.confirm) {
          const banquetList = this.data.banquetList.filter(f => f.id !== id);
          this.setData({ banquetList });
          wx.showToast({ title: '已删除', icon: 'none' });
        }
      }
    });
  },
  onShowDetail(e) {
    const id = e.currentTarget.dataset.id;
    const banquet = this.data.banquetList.find(b => b.id === id);
    if (banquet) {
      this.setData({ detailItem: banquet, showDetailModal: true });
    }
  },
  closeDetailModal() {
    this.setData({ showDetailModal: false, detailItem: {} });
  },
  onNavigate() {
    const { location } = this.data.detailItem;
    if (!location) return;
    wx.showModal({
      title: '导航地址',
      content: location,
      confirmText: '复制地址',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          wx.setClipboardData({
            data: location,
            success: () => {
              wx.showToast({ title: '地址已复制，可在地图App中粘贴导航', icon: 'none' });
            }
          });
        }
      }
    });
  }
});