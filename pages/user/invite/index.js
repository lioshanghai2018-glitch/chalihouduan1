const api = require('../../../utils/api.js');

Page({
  data: {
    inviteCodes: [],
    loading: true
  },
  onLoad() {
    this.loadInviteCodes();
  },
  loadInviteCodes() {
    api.getInviteCodes().then(res => {
      this.setData({
        inviteCodes: res.codes,
        loading: false
      });
    }).catch(() => {
      this.setData({ loading: false });
    });
  },
  onCopyCode(e) {
    const code = e.currentTarget.dataset.code;
    wx.setClipboardData({
      data: code,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'none' });
      }
    });
  },
  onClaimReward(e) {
    const index = e.currentTarget.dataset.index;
    const code = this.data.inviteCodes[index];

    if (code.rewardClaimed) return;

    api.claimInviteReward(code.code).then(res => {
      const key = `inviteCodes[${index}].rewardClaimed`;
      this.setData({ [key]: true });
      wx.showToast({ title: '已领取' + res.days + '天会员', icon: 'success' });
    }).catch(err => {
      wx.showToast({ title: err.msg || '领取失败', icon: 'none' });
    });
  },
  onShareAppMessage() {
    const codes = this.data.inviteCodes;
    const availableCode = codes.find(c => c.status === 'unused');
    const shareCode = availableCode ? availableCode.code : codes[0].code;

    return {
      title: '查礼 · 邀请好友得会员',
      path: '/pages/welcome/index?invite_code=' + shareCode
    };
  }
});