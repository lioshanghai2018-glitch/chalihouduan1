// 模拟数据
const mockInviteCodes = [
  { code: 'ABC12345', status: 'unused', usedBy: null, rewardClaimed: false },
  { code: 'DEF67890', status: 'used', usedBy: '张三', rewardClaimed: true },
  { code: 'GHI11223', status: 'used', usedBy: '李四', rewardClaimed: false }
];

Page({
  data: {
    inviteCodes: [],
    loading: true
  },
  onLoad() {
    this.loadInviteCodes();
  },
  loadInviteCodes() {
    // 模拟API调用
    setTimeout(() => {
      this.setData({
        inviteCodes: mockInviteCodes,
        loading: false
      });
    }, 500);

    // 实际应该是:
    // wx.request({
    //   url: '/api/membership/invite-codes',
    //   method: 'GET',
    //   success: (res) => {
    //     this.setData({ inviteCodes: res.data, loading: false });
    //   }
    // });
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

    // 调用API兑换奖励
    // wx.request({
    //   url: '/api/membership/redeem-invite-reward',
    //   method: 'POST',
    //   data: { code: code.code },
    //   success: (res) => {
    //     this.setData({ [`inviteCodes[${index}].rewardClaimed`]: true });
    //     wx.showToast({ title: '已领取7天会员', icon: 'success' });
    //   }
    // });

    // 模拟
    const key = `inviteCodes[${index}].rewardClaimed`;
    this.setData({ [key]: true });
    wx.showToast({ title: '已领取7天会员', icon: 'success' });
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