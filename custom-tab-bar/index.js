Component({
  data: {
    selected: 0
  },
  methods: {
    switchTab(e) {
      const { index, url } = e.currentTarget.dataset;
      this.setData({ selected: index });
      wx.switchTab({ url });
    },
    onVoiceTap() {
      const pages = getCurrentPages();
      const currentPage = pages[pages.length - 1];
      if (currentPage && typeof currentPage.showVoicePanel === 'function') {
        currentPage.showVoicePanel();
      } else {
        wx.showToast({ title: '语音功能开发中', icon: 'none' });
      }
    }
  }
});
