Page({
  data: {
    currentYear: 2026,
    availableYears: [2024, 2025, 2026],
    totalAmount: 0,
    totalAmountDisplay: '0',
    giftCount: 0,
    banquetCount: 0,
    maxAmount: 0,
    maxAmountDisplay: '0',
    monthlyData: [],
    topRecipients: [],
    hasData: false,
    showPoster: false,
    posterImagePath: ''
  },
  onLoad() {
    this.loadYearData(this.data.currentYear);
  },
  async loadYearData(year) {
    try {
      const db = wx.cloud.database();
      const _ = db.command;
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year + 1, 0, 1);
      const countResult = await db.collection('gifts').where({
        direction: 'give',
        date: _.gte(startDate).and(_.lt(endDate))
      }).count();
      const total = countResult.total;
      if (total === 0) {
        this.setData({
          totalAmount: 0, totalAmountDisplay: '0',
          giftCount: 0, banquetCount: 0,
          maxAmount: 0, maxAmountDisplay: '0',
          monthlyData: this.initEmptyMonths(),
          topRecipients: [], hasData: false
        });
        return;
      }
      let allRecords = [];
      const batchSize = 20;
      for (let i = 0; i < total; i += batchSize) {
        const res = await db.collection('gifts').where({
          direction: 'give',
          date: _.gte(startDate).and(_.lt(endDate))
        }).skip(i).limit(batchSize).get();
        allRecords = allRecords.concat(res.data);
      }
      let totalAmount = 0, maxAmount = 0;
      let monthlyAmounts = new Array(12).fill(0);
      let recipientMap = {};
      allRecords.forEach(record => {
        const amount = record.amount || 0;
        totalAmount += amount;
        if (amount > maxAmount) maxAmount = amount;
        const month = new Date(record.date).getMonth();
        monthlyAmounts[month] += amount;
        const key = record.name || 'unknown';
        if (!recipientMap[key]) {
          recipientMap[key] = { name: record.name || 'unknown', relation: record.relation || '', amount: 0 };
        }
        recipientMap[key].amount += amount;
      });
      const maxMonthly = Math.max(...monthlyAmounts, 1);
      const monthlyData = monthlyAmounts.map((amount, index) => ({
        month: index + 1, amount,
        barHeight: amount > 0 ? Math.max((amount / maxMonthly) * 100, 4) : 0
      }));
      const topRecipients = Object.values(recipientMap)
        .sort((a, b) => b.amount - a.amount).slice(0, 5)
        .map(r => ({ ...r, amount: r.amount.toLocaleString() }));
      const banquetRes = await db.collection('banquets').where({
        date: _.gte(startDate).and(_.lt(endDate))
      }).count();
      this.setData({
        totalAmount, totalAmountDisplay: totalAmount.toLocaleString(),
        giftCount: allRecords.length, banquetCount: banquetRes.total,
        maxAmount, maxAmountDisplay: maxAmount.toLocaleString(),
        monthlyData, topRecipients, hasData: true
      });
    } catch (err) {
      console.error('loadYearData error:', err);
      this.loadDemoData();
    }
  },
  loadDemoData() {
    const demoMonthly = [800, 0, 1200, 600, 0, 2000, 500, 0, 1500, 800, 0, 2400];
    const maxM = Math.max(...demoMonthly, 1);
    this.setData({
      totalAmount: 9800, totalAmountDisplay: '9,800',
      giftCount: 18, banquetCount: 4,
      maxAmount: 2000, maxAmountDisplay: '2,000',
      monthlyData: demoMonthly.map((v, i) => ({
        month: i + 1, amount: v,
        barHeight: v > 0 ? Math.max((v / maxM) * 100, 4) : 0
      })),
      topRecipients: [
        { name: '王建国', relation: '同事', amount: '2,000' },
        { name: '李明', relation: '同学', amount: '1,600' },
        { name: '张丽', relation: '表姐', amount: '1,200' },
        { name: '赵强', relation: '邻居', amount: '1,000' },
        { name: '刘芳', relation: '朋友', amount: '800' }
      ],
      hasData: true
    });
  },
  initEmptyMonths() {
    return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, amount: 0, barHeight: 0 }));
  },
  prevYear() {
    const years = this.data.availableYears;
    const idx = years.indexOf(this.data.currentYear);
    if (idx > 0) {
      const newYear = years[idx - 1];
      this.setData({ currentYear: newYear });
      this.loadYearData(newYear);
    }
  },
  nextYear() {
    const years = this.data.availableYears;
    const idx = years.indexOf(this.data.currentYear);
    if (idx < years.length - 1) {
      const newYear = years[idx + 1];
      this.setData({ currentYear: newYear });
      this.loadYearData(newYear);
    }
  },
  onBarTap(e) {
    const month = e.currentTarget.dataset.month;
    const amount = this.data.monthlyData[month - 1].amount;
    if (amount > 0) {
      wx.showToast({ title: month + '月: ¥' + amount.toLocaleString(), icon: 'none' });
    }
  },
  generatePoster() {
    wx.showLoading({ title: '生成海报...' });
    const sysInfo = wx.getSystemInfoSync();
    const scale = sysInfo.windowWidth / 750;
    const cw = Math.round(600 * scale);
    const ch = Math.round(1068 * scale);
    const ctx = wx.createCanvasContext('posterCanvas', this);

    // background
    const grd = ctx.createLinearGradient(0, 0, 0, ch);
    grd.addColorStop(0, '#1a1a2e');
    grd.addColorStop(0.5, '#2C3E50');
    grd.addColorStop(1, '#1a1a2e');
    ctx.setFillStyle(grd);
    ctx.fillRect(0, 0, cw, ch);

    // decorative circles
    ctx.beginPath();
    ctx.arc(cw * 0.8, ch * 0.1, cw * 0.33, 0, 2 * Math.PI);
    ctx.setFillStyle('rgba(212,168,83,0.06)');
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cw * 0.17, ch * 0.75, cw * 0.27, 0, 2 * Math.PI);
    ctx.setFillStyle('rgba(212,168,83,0.04)');
    ctx.fill();

    // title: 我的2026
    ctx.setFillStyle('rgba(255,255,255,0.7)');
    ctx.setFontSize(Math.round(24 * scale));
    ctx.setTextAlign('center');
    ctx.fillText('我的' + this.data.currentYear, cw / 2, ch * 0.12);

    // title: 年度人情账单
    ctx.setFillStyle('#FFFFFF');
    ctx.setFontSize(Math.round(40 * scale));
    ctx.fillText('年度人情账单', cw / 2, ch * 0.16);

    // divider line
    ctx.setStrokeStyle('rgba(212,168,83,0.3)');
    ctx.setLineWidth(1);
    ctx.beginPath();
    ctx.moveTo(cw / 2 - 100 * scale, ch * 0.19);
    ctx.lineTo(cw / 2 + 100 * scale, ch * 0.19);
    ctx.stroke();

    // big amount
    ctx.setFillStyle('#D4A853');
    ctx.setFontSize(Math.round(80 * scale));
    ctx.fillText('¥' + this.data.totalAmountDisplay, cw / 2, ch * 0.28);

    // label
    ctx.setFillStyle('rgba(255,255,255,0.5)');
    ctx.setFontSize(Math.round(22 * scale));
    ctx.fillText('年随礼支出', cw / 2, ch * 0.32);

    // 3 stats
    const statsY = ch * 0.38;
    const statItems = [
      { value: this.data.giftCount + '次', label: '随礼' },
      { value: this.data.banquetCount + '场', label: '宴席' },
      { value: '¥' + this.data.maxAmountDisplay, label: '最高' }
    ];
    statItems.forEach((item, i) => {
      const x = cw * 0.2 + i * cw * 0.3;
      ctx.setFillStyle('#D4A853');
      ctx.setFontSize(Math.round(32 * scale));
      ctx.fillText(item.value, x, statsY);
      ctx.setFillStyle('rgba(255,255,255,0.4)');
      ctx.setFontSize(Math.round(20 * scale));
      ctx.fillText(item.label, x, statsY + 28 * scale);
    });

    // mini monthly chart
    const chartTop = ch * 0.46;
    const chartH = ch * 0.15;
    const barW = Math.round(16 * scale);
    const gap = (cw - 60 * scale) / 12;
    const maxVal = Math.max(...this.data.monthlyData.map(m => m.amount), 1);
    this.data.monthlyData.forEach((m, i) => {
      const x = 30 * scale + i * gap + gap / 2;
      const barH = m.amount > 0 ? Math.max((m.amount / maxVal) * chartH, 4 * scale) : 0;
      ctx.setFillStyle('rgba(255,255,255,0.08)');
      ctx.fillRect(x - barW / 2, chartTop, barW, chartH);
      if (barH > 0) {
        ctx.setFillStyle('#D4A853');
        ctx.fillRect(x - barW / 2, chartTop + chartH - barH, barW, barH);
      }
      ctx.setFillStyle('rgba(255,255,255,0.35)');
      ctx.setFontSize(Math.round(14 * scale));
      ctx.fillText(m.month + '', x, chartTop + chartH + 16 * scale);
    });

    // top 3 recipients
    if (this.data.topRecipients.length > 0) {
      const rankTop = ch * 0.68;
      ctx.setFillStyle('rgba(255,255,255,0.5)');
      ctx.setFontSize(Math.round(20 * scale));
      ctx.fillText('人情 TOP3', cw / 2, rankTop);

      this.data.topRecipients.slice(0, 3).forEach((r, i) => {
        const y = rankTop + (i + 1) * 36 * scale;
        ctx.setFillStyle('rgba(255,255,255,0.6)');
        ctx.setFontSize(Math.round(18 * scale));
        ctx.setTextAlign('left');
        ctx.fillText((i + 1) + '. ' + r.name, cw * 0.15, y);
        ctx.setTextAlign('right');
        ctx.setFillStyle('#D4A853');
        ctx.fillText('¥' + r.amount, cw * 0.85, y);
      });
      ctx.setTextAlign('center');
    }

    // QR placeholder
    const qrY = ch * 0.82;
    const qrSize = 80 * scale;
    ctx.setFillStyle('rgba(255,255,255,0.1)');
    ctx.fillRect(cw / 2 - qrSize / 2, qrY, qrSize, qrSize);
    ctx.setFillStyle('rgba(255,255,255,0.3)');
    ctx.setFontSize(Math.round(14 * scale));
    ctx.fillText('小程序码', cw / 2, qrY + qrSize / 2 + 6 * scale);

    // QR label
    ctx.setFillStyle('rgba(255,255,255,0.4)');
    ctx.setFontSize(Math.round(18 * scale));
    ctx.fillText('扫码记录你的人情账', cw / 2, qrY + qrSize + 28 * scale);

    // brand
    ctx.setFillStyle('rgba(255,255,255,0.25)');
    ctx.setFontSize(Math.round(16 * scale));
    ctx.fillText('查礼 · 人情往来不糊涂', cw / 2, ch - 30 * scale);

    ctx.draw(false, () => {
      setTimeout(() => {
        wx.canvasToTempFilePath({
          canvasId: 'posterCanvas',
          quality: 1,
          success: (res) => {
            wx.hideLoading();
            this.setData({ posterImagePath: res.tempFilePath, showPoster: true });
          },
          fail: (err) => {
            wx.hideLoading();
            console.error('canvasToTempFilePath fail:', err);
            wx.showToast({ title: '海报生成失败，请重试', icon: 'none' });
          }
        }, this);
      }, 800);
    });
  },
  savePoster() {
    wx.saveImageToPhotosAlbum({
      filePath: this.data.posterImagePath,
      success: () => {
        wx.showToast({ title: '已保存到相册', icon: 'success' });
        this.setData({ showPoster: false });
      },
      fail: (err) => {
        if (err.errMsg.indexOf('auth deny') !== -1) {
          wx.showModal({
            title: '提示', content: '需要授权保存图片到相册',
            confirmText: '去授权',
            success: (res) => { if (res.confirm) wx.openSetting(); }
          });
        }
      }
    });
  },
  shareToFriend() {
    wx.showToast({ title: '请点击右上角转发', icon: 'none' });
  },
  closePoster() { this.setData({ showPoster: false }); },
  onShareAppMessage() {
    return {
      title: '我' + this.data.currentYear + '年随礼花了¥' + this.data.totalAmountDisplay + '，看看你的',
      path: '/pages/index/index',
      imageUrl: this.data.posterImagePath || ''
    };
  }
});