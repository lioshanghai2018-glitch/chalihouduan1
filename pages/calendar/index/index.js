const api = require('../../../utils/api.js');

Page({
  data: {
    currentYear: 2026,
    currentMonth: 5,
    weeks: ['日', '一', '二', '三', '四', '五', '六'],
    days: [],
    banquetList: [],
    showAddModal: false,
    showBottomSheet: false,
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
    selectedDateBanquets: [],
    allMonthEvents: [],
    displayEvents: [],
    currentBanquet: {}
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
    this.loadEvents();
  },
  loadEvents() {
    const { currentYear, currentMonth } = this.data;
    const month = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    Promise.all([api.getUpcoming(), api.getEventsByMonth(month)]).then(([upcomingRes, monthRes]) => {
      const allEventsMap = new Map();
      [...upcomingRes.events, ...monthRes.events].forEach(e => {
        allEventsMap.set(e.id, e);
      });
      const allEvents = Array.from(allEventsMap.values());

      const banquetDates = allEvents.map(e => e.event_date);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const upcomingList = allEvents.map(event => {
        const banquetDate = new Date(event.event_date);
        const diffDays = Math.ceil((banquetDate - today) / (1000 * 60 * 60 * 24));

        const dateObj = new Date(event.event_date);
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        let dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
        if (event.event_time) {
          dateStr += ' ' + event.event_time;
        }

        return { ...event, diffDays, dateStr };
      }).filter(b => b.diffDays >= 0 && b.diffDays <= 10);

      // 为allMonthEvents也添加dateStr
      const allMonthEventsWithDateStr = allEvents.map(event => {
        const dateObj = new Date(event.event_date);
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        let dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
        return { ...event, dateStr };
      });

      this.setData({ banquetDates, banquetList: upcomingList, allMonthEvents: allMonthEventsWithDateStr, displayEvents: allMonthEventsWithDateStr });
      this.generateCalendar();
    }).catch(() => {});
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
  getTypeName(type) {
    const typeMap = { wedding: '结婚', move: '搬迁', college: '升学', baby: '满月', other: '其他', birthday: '生日' };
    return typeMap[type] || type;
  },
  getTypeColor(type) {
    const colorMap = {
      wedding: '#C0392B',
      move: '#D4A853',
      college: '#D4A853',
      baby: '#D4A853',
      birthday: '#2C3E50',
      other: '#555'
    };
    return colorMap[type] || '#2C3E50';
  },
  prevMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 1) {
      currentMonth = 12;
      currentYear--;
    } else {
      currentMonth--;
    }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [], displayEvents: [] });
    this.generateCalendar();
    this.loadEvents();
  },
  nextMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 12) {
      currentMonth = 1;
      currentYear++;
    } else {
      currentMonth++;
    }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [], displayEvents: [] });
    this.generateCalendar();
    this.loadEvents();
  },
  onDayTap(e) {
    const dateStr = e.currentTarget.dataset.date;
    if (!dateStr) return;

    const allMonthEvents = this.data.allMonthEvents;
    const selectedEvents = allMonthEvents.filter(b => b.event_date === dateStr).map(banquet => {
      const dateObj = new Date(banquet.event_date);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const dateStr2 = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
      return { ...banquet, dateStr: dateStr2, isSelected: true };
    });
    this.setData({
      selectedDate: dateStr,
      selectedDateBanquets: selectedEvents,
      displayEvents: selectedEvents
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
    const { addForm } = this.data;
    if (!addForm.name || !addForm.date) {
      wx.showToast({ title: '请填写姓名和日期', icon: 'none' });
      return;
    }
    api.createEvent({
      title: addForm.name,
      event_type: 'other',
      event_date: addForm.date,
      event_time: addForm.time,
      location: addForm.location
    }).then(() => {
      wx.showToast({ title: '添加成功', icon: 'none' });
      this.setData({ showAddModal: false, addForm: { name: '', date: '', time: '', location: '' } });
      this.loadEvents();
    }).catch(() => {
      wx.showToast({ title: '添加失败', icon: 'none' });
    });
  },
  onSwipeStart(e) {
    this.setData({
      swipeStartX: e.touches[0].clientX,
      activeSwipeIndex: e.currentTarget.dataset.index
    });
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
          api.deleteEvent(id).then(() => {
            const banquetList = this.data.banquetList.filter(f => f.id !== id);
            this.setData({ banquetList });
            this.loadEvents();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  },
  onShowDetail(e) {
    const id = e.currentTarget.dataset.id;
    const banquet = this.data.displayEvents.find(b => b.id === id) || this.data.allMonthEvents.find(b => b.id === id);
    if (banquet) {
      // 提取人名（去除宴席类型后缀）
      const name = banquet.title.replace(/(搬迁宴|满月酒|婚宴|寿宴|丧宴|宴席|酒席|升学宴|乔迁宴)$/, '').trim();
      // 构建日期显示
      const dateObj = new Date(banquet.event_date);
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      const dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekdays[dateObj.getDay()];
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
            date: banquet.event_date,
            dateStr: dateStr,
            location: banquet.location
          },
          showBottomSheet: true
        });
      }).catch(() => {
        this.setData({
          currentBanquet: {
            ...banquet,
            name: name,
            records: [],
            balance: 0,
            date: banquet.event_date,
            dateStr: dateStr,
            location: banquet.location
          },
          showBottomSheet: true
        });
      });
    }
  },
  closeBottomSheet() {
    this.setData({ showBottomSheet: false, currentBanquet: {} });
  },
  goToCalendar() {
    this.closeBottomSheet();
  },
  addReminder() {
    wx.showToast({ title: '提醒功能开发中', icon: 'none' });
  },
  onNavigate() {
    const { location } = this.data.currentBanquet;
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
  },
  closeDetailModal() {
    this.setData({ showDetailModal: false, detailItem: {} });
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
            this.closeBottomSheet();
            this.loadEvents();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => {
            wx.showToast({ title: '删除失败', icon: 'none' });
          });
        }
      }
    });
  }
});