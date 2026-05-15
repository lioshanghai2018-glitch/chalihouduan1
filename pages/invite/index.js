const { calendars } = require('../../utils/mock.js');

Page({
  data: {
    eventData: null,
    loading: true,
    showAddConfirm: false,
    eventId: ''
  },
  onLoad(options) {
    const { eventId, type } = options;

    if (type === 'invite' && eventId) {
      // 从分享链接进入
      this.setData({ eventId, loading: true });

      // 模拟从服务器获取事件数据
      // 这里使用本地mock数据模拟
      setTimeout(() => {
        const event = calendars.find(c => c.id === parseInt(eventId));
        if (event) {
          this.setData({
            eventData: event,
            loading: false
          });
        } else {
          // 新事件演示数据
          this.setData({
            eventData: {
              id: eventId,
              name: '张三婚礼',
              type: 'move',
              date: '2026-06-18',
              time: '11:00',
              location: '上海外滩酒店'
            },
            loading: false
          });
        }
      }, 500);
    } else {
      this.setData({ loading: false });
    }
  },
  onAddToCalendar() {
    this.setData({ showAddConfirm: true });
  },
  onSaveLocal() {
    wx.showToast({ title: '保存功能开发中', icon: 'none' });
  },
  confirmAdd() {
    const { eventData } = this.data;
    if (!eventData) return;

    // 添加到本地日历
    const newCalendar = {
      id: Date.now(),
      name: eventData.name,
      type: eventData.type || 'move',
      date: eventData.date,
      time: eventData.time || '12:00',
      location: eventData.location,
      dateStr: `${eventData.date} ${eventData.time || '12:00'}`
    };

    // 实际应该调用API保存到服务器
    // 这里模拟添加成功
    wx.showModal({
      title: '已添加到日历',
      content: `"${eventData.name}"已添加到您的宴席日历`,
      confirmText: '查看日历',
      cancelText: '返回首页',
      success: (res) => {
        if (res.confirm) {
          wx.switchTab({ url: '/pages/index/index/index' });
        } else {
          wx.switchTab({ url: '/pages/index/index/index' });
        }
      }
    });
  },
  cancelAdd() {
    this.setData({ showAddConfirm: false });
  },
  goHome() {
    wx.switchTab({ url: '/pages/index/index/index' });
  },
  onShareAppMessage() {
    const { eventId } = this.data;
    return {
      title: '查礼 · 办事通知',
      path: `/pages/invite/index?eventId=${eventId}&type=invite`
    };
  }
});
