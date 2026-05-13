const api = require('../../../utils/api.js');

Page({
  data: {
    eventType: '',
    eventName: '',
    date: '',
    time: '',
    location: '',
    remark: '',
    showPreview: false,
    generatedCard: null,
    eventId: null
  },
  onLoad(options) {
    if (options.eventId) {
      this.setData({ eventId: options.eventId });
    }

    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    const timeStr = '12:00';
    this.setData({ date: dateStr, time: timeStr });
  },
  getTypeConfig(type) {
    const configs = {
      'xi': { label: '囍', subLabel: '婚/订', color: '#2C3E50', textColor: '#C9A96E', wish: '百年好合，万事如意' },
      'qing': { label: '庆', subLabel: '寿/满月/升学/乔迁', color: '#2C3E50', textColor: '#C9A96E', wish: '' },
      'ju': { label: '聚', subLabel: '家宴/聚会', color: '#2C3E50', textColor: '#FFFFFF', wish: '恭候光临' },
      'zang': { label: '奠', subLabel: '丧/追悼', color: '#1A1A2E', textColor: '#FFFFFF', wish: '' }
    };
    return configs[type] || {};
  },
  getWishByEventName(name) {
    if (name.includes('寿') || name.includes('生辰')) return '福如东海，寿比南山';
    if (name.includes('满月')) return '健康成长，平安喜乐';
    if (name.includes('升学') || name.includes('高考') || name.includes('毕业')) return '学业有成，前程似锦';
    if (name.includes('乔迁')) return '乔迁之喜，福地呈祥';
    if (name.includes('订婚')) return '订结良缘，百年好合';
    return '喜事临门，吉祥如意';
  },
  onEventTypeSelect(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ eventType: type });
  },
  onEventNameInput(e) {
    this.setData({ eventName: e.detail.value });
  },
  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },
  onTimeChange(e) {
    this.setData({ time: e.detail.value });
  },
  onLocationInput(e) {
    this.setData({ location: e.detail.value });
  },
  onRemarkInput(e) {
    this.setData({ remark: e.detail.value });
  },
  toChineseDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const chineseNums = ['〇', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    const yearStr = String(year).split('').map(d => chineseNums[parseInt(d)]).join('');
    const monthStr = month < 10 ? chineseNums[month] : month < 20 ? '十' + (month > 10 ? chineseNums[month - 10] : '') : '二十' + (month > 20 ? chineseNums[month - 20] : '');
    const dayStr = day < 10 ? chineseNums[day] : day < 20 ? '十' + (day > 10 ? chineseNums[day - 10] : '') : day < 30 ? '二十' + (day > 20 ? chineseNums[day - 20] : '') : '三十' + (day > 30 ? chineseNums[day - 30] : '');
    return { yearStr, monthStr, dayStr, full: `${monthStr}月${dayStr}日` };
  },
  onPreview() {
    const { eventType, eventName, date, time, location } = this.data;
    if (!eventType || !eventName || !date || !time || !location) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    const config = this.getTypeConfig(eventType);
    const wish = eventType === 'qing' ? this.getWishByEventName(eventName) : config.wish;

    const card = {
      type: eventType,
      typeLabel: config.label,
      typeColor: config.textColor,
      eventName,
      date: this.toChineseDate(date),
      time,
      location,
      wish,
      showWish: !!wish
    };

    this.setData({ generatedCard: card, showPreview: true });
  },
  onSave() {
    const { eventType, eventName, date, time, location, remark } = this.data;
    api.createInvitation({
      card_type: eventType,
      title: eventName,
      event_date: date,
      event_time: time,
      location,
      blessing: remark
    }).then(res => {
      this.setData({ eventId: res.invitation.id });
      wx.showToast({ title: '已保存', icon: 'none' });
    }).catch(() => {
      wx.showToast({ title: '保存失败', icon: 'none' });
    });
  },
  onShareAppMessage() {
    const { eventId } = this.data;
    const sharePath = `/pages/invite/index?eventId=${eventId || 'new'}&type=invite`;
    return {
      title: '查礼 · 办事通知',
      path: sharePath
    };
  },
  onSaveImage() {
    wx.showToast({ title: '正在生成图片...', icon: 'none' });

    const canvas = wx.createCanvasContext('inviteCanvas');

    canvas.setFillStyle('#2C3E50');
    canvas.fillRect(0, 0, 600, 800);

    const card = this.data.generatedCard;

    canvas.setFontSize(80);
    canvas.setFillStyle(card.type === 'zang' ? '#FFFFFF' : '#C9A96E');
    canvas.setTextAlign('center');
    canvas.fillText(card.typeLabel, 300, 140);

    canvas.setFontSize(42);
    canvas.setFillStyle('#FFFFFF');
    canvas.fillText(card.eventName, 300, 240);

    canvas.setStrokeStyle('rgba(201, 169, 110, 0.5)');
    canvas.setLineWidth(1);
    canvas.beginPath();
    canvas.moveTo(150, 280);
    canvas.lineTo(250, 280);
    canvas.moveTo(350, 280);
    canvas.lineTo(450, 280);
    canvas.endPath();
    canvas.stroke();

    canvas.setFillStyle('rgba(201, 169, 110, 0.6)');
    canvas.beginPath();
    canvas.arc(300, 280, 4, 0, 2 * Math.PI);
    canvas.fill();

    canvas.setFontSize(32);
    canvas.setFillStyle('rgba(255, 255, 255, 0.75)');
    canvas.fillText(card.date.full, 300, 360);

    canvas.fillText(card.time + '开席', 300, 420);

    canvas.fillText(card.location, 300, 480);

    if (card.showWish && card.type !== 'zang') {
      canvas.setFontSize(24);
      canvas.setFillStyle('rgba(201, 169, 110, 0.8)');
      canvas.fillText(card.wish, 300, 560);
    }

    canvas.setFontSize(20);
    canvas.setFillStyle('rgba(201, 169, 110, 0.5)');
    canvas.fillText('查 礼', 300, 700);

    canvas.draw();

    setTimeout(() => {
      wx.canvasToTempFilePath({
        canvasId: 'inviteCanvas',
        success: (res) => {
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success: () => {
              wx.showToast({ title: '已保存到相册', icon: 'none' });
            },
            fail: () => {
              wx.showToast({ title: '保存失败', icon: 'none' });
            }
          });
        },
        fail: () => {
          wx.showToast({ title: '生成失败', icon: 'none' });
        }
      });
    }, 500);
  },
  onCopyText() {
    const card = this.data.generatedCard;
    if (!card) return;

    const text = `【${card.typeLabel}事邀请】
${card.eventName}
${card.date} ${card.time}
地点：${card.location}
${card.showWish ? card.wish + '\n' : ''}
—— 查礼`;

    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showToast({ title: '已复制到剪贴板', icon: 'none' });
      }
    });
  },
  closePreview() {
    this.setData({ showPreview: false });
  },
  onBack() {
    if (this.data.showPreview) {
      this.setData({ showPreview: false });
    } else {
      wx.navigateBack();
    }
  }
});