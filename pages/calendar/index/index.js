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
    addForm: { name: '', date: '', time: '', location: '' },
    banquetDates: [],
    swipeStartX: 0,
    swipeCurrentX: 0,
    activeSwipeIndex: -1,
    selectedDate: '',
    selectedDateBanquets: [],
    allMonthEvents: []
  },
  onLoad() {
    const app = getApp();
    if (app.globalData.needPassword && !app.globalData.isUnlocked) {
      wx.redirectTo({ url: '/pages/user/lock/index' });
      return;
    }
    const now = new Date();
    this.setData({ currentYear: now.getFullYear(), currentMonth: now.getMonth() + 1 });
    this.generateCalendar();
    this.loadEvents();
  },
  onShow() {
    this.loadEvents();
  },
  loadEvents() {
    const api = require('../../../utils/api.js');
    const { currentYear, currentMonth } = this.data;
    const month = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    console.log('[calendar] loadEvents called, month:', month);

    api.getEventsByMonth(month).then(res => {
      console.log('[calendar] getEventsByMonth res:', res);
      const events = res.data || [];
      const banquetDates = events.map(e => e.event_date);
      console.log('[calendar] events:', events.length, 'banquetDates:', banquetDates);

      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const weekDays = ['周日','周一','周二','周三','周四','周五','周六'];
      const processedEvents = events.map(e => {
        const d = new Date(e.event_date);
        return {
          ...e,
          dayNum: d.getDate(),
          weekDay: weekDays[d.getDay()]
        };
      });
      const upcomingList = processedEvents.map(event => {
        const banquetDate = new Date(event.event_date);
        const diffDays = Math.ceil((banquetDate - today) / (1000 * 60 * 60 * 24));
        const dateObj = new Date(event.event_date);
        let dateStr = (dateObj.getMonth() + 1) + '月' + dateObj.getDate() + '日 ' + weekDays[dateObj.getDay()];
        if (event.event_time) dateStr += ' ' + event.event_time;
        return { ...event, id: event._id, diffDays, dateStr };
      }).filter(b => b.diffDays >= 0 && b.diffDays <= 10);

      this.setData({ banquetDates, banquetList: upcomingList, allMonthEvents: events, upcomingEvents: upcomingList });
      this.generateCalendar();
    }).catch(() => {});
  },
  generateCalendar() {
    const { currentYear, currentMonth } = this.data;
    const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push({ day: '', hasBanquet: false });
    for (let i = 1; i <= daysInMonth; i++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const hasBanquet = this.data.banquetDates.includes(dateStr);
      days.push({ day: i, hasBanquet, dateStr });
    }
    this.setData({ days });
  },
  getTypeName(type) {
    const typeMap = { wedding: '结婚', move: '搬迁', college: '升学', baby: '满月', other: '其他', birthday: '生日', 囍: '结婚', 庆: '庆祝', 聚: '聚会', 葬: '丧事' };
    return typeMap[type] || type;
  },
  prevMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 1) { currentMonth = 12; currentYear--; } else { currentMonth--; }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [] });
    this.generateCalendar();
    this.loadEvents();
  },
  nextMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 12) { currentMonth = 1; currentYear++; } else { currentMonth++; }
    this.setData({ currentYear, currentMonth, selectedDate: '', selectedDateBanquets: [] });
    this.generateCalendar();
    this.loadEvents();
  },
  onDayTap(e) {
    const date = e.currentTarget.dataset.date || e.detail.date;
    if (!date) return;
    const events = this.data.allMonthEvents.filter(ev => ev.event_date === date);
    if (events.length > 0) {
      const evt = events[0];
      wx.navigateTo({ url: '/pages/event/detail/index?id=' + evt._id + '&name=' + encodeURIComponent(evt.name || evt.title || '') });
    }
  },
  goSearchResult(e) {
    const name = e.currentTarget.dataset.name;
    wx.navigateTo({ url: '/pages/search/result/index?name=' + encodeURIComponent(name) });
  },
  goToEventDetail(e) {
    const id = e.currentTarget.dataset.id;
    const name = e.currentTarget.dataset.name;
    console.error('[calendar] goToEventDetail id:', id, 'name:', name)
    wx.navigateTo({ url: '/pages/event/detail/index?id=' + id + '&name=' + encodeURIComponent(name || '') });
  },
  onEventTap(e) {
    const date = e.currentTarget.dataset.date;
    if (date) {
      wx.navigateTo({ url: '/pages/calendar/day/index?date=' + date });
    }
  },
  toggleAddModal() {
    const initForm = { name: '', date: this.data.selectedDate || '', time: '11:00', location: '' };
    this.setData({ showAddModal: !this.data.showAddModal, addForm: initForm });
  },
  onNameInput(e) { this.setData({ addForm: { ...this.data.addForm, name: e.detail.value } }); },
  onDateChange(e) { this.setData({ addForm: { ...this.data.addForm, date: e.detail.value } }); },
  onTimeChange(e) { this.setData({ addForm: { ...this.data.addForm, time: e.detail.value } }); },
  onLocationInput(e) { this.setData({ addForm: { ...this.data.addForm, location: e.detail.value } }); },
  onAddConfirm() {
    const { addForm } = this.data;
    if (!addForm.name || !addForm.date) { wx.showToast({ title: '请填写姓名和日期', icon: 'none' }); return; }
    this.addEvent();
  },
  async addEvent() {
    const { addForm } = this.data;
    if (!addForm.name || !addForm.date) {
      wx.showToast({ title: '请填写姓名和日期', icon: 'none' });
      return;
    }
    try {
      const api = require('../../../utils/api.js');
      const eventData = {
        name: addForm.name,
        event_date: addForm.date,
        event_time: addForm.time || '',
        event_type: addForm.type || 'other',
        location: addForm.location || ''
      };
      console.log('[calendar] addEvent sending:', eventData);
      const res = await api.createEvent(eventData);
      console.log('[calendar] addEvent res:', res);
      wx.showToast({ title: '添加成功', icon: 'success' });
      this.setData({ showAddModal: false, addForm: { name: '', date: '', time: '', location: '' } });
      this.loadEvents();
    } catch (err) {
      console.error('addEvent fail:', err);
      wx.showToast({ title: '添加失败: ' + (err.errMsg || err.message || '未知错误'), icon: 'none', duration: 3000 });
    }
  },
  onSwipeStart(e) {
    this.setData({ swipeStartX: e.touches[0].clientX, activeSwipeIndex: e.currentTarget.dataset.index });
    const banquetList = this.data.banquetList.map((item, i) => { if (i !== e.currentTarget.dataset.index) item.translateX = 0; return item; });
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
          const api = require('../../../utils/api.js');
          api.deleteEvent(id).then(() => {
            const banquetList = this.data.banquetList.filter(f => f.id !== id);
            this.setData({ banquetList });
            this.loadEvents();
            wx.showToast({ title: '已删除', icon: 'none' });
          }).catch(() => { wx.showToast({ title: '删除失败', icon: 'none' }); });
        }
      }
    });
  },
  onShowDetail(e) {
    const id = e.currentTarget.dataset.id;
    const banquet = this.data.banquetList.find(b => b.id === id);
    if (banquet) {
      this.setData({ detailItem: { ...banquet, name: banquet.name }, showDetailModal: true });
    }
  },
  closeDetailModal() { this.setData({ showDetailModal: false, detailItem: {} }); },
  onNavigate() {
    const { location } = this.data.detailItem;
    if (!location) return;
    wx.showModal({
      title: '导航地址',
      content: location,
      confirmText: '复制地址',
      cancelText: '取消',
      success: (res) => { if (res.confirm) wx.setClipboardData({ data: location, success: () => wx.showToast({ title: '地址已复制', icon: 'none' }) }); }
    });
  }
});