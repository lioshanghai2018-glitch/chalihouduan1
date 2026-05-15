一下# 礼金簿 v4→v5 修改指令

## 1. 删家庭组

- 删 `pages/user/family/` 整个目录
- app.json 删 `"pages/user/family/index"` 那行
- 我的页面 WXML 删家庭组卡片
- 我的页面 JS 删所有 family 相关 data 和方法
- 首页删家庭空间逻辑

## 2. 新增欢迎页（核心改动）

新增页面 `pages/welcome/index`，设为 app.json 的第一个页面（启动页）。

**新启动流程**：
1. 打开小程序 → 进入欢迎页
2. 欢迎页点击"微信登录" → 调用 wx.login
3. 登录成功 → 检查会员状态
   - 新用户 → 自动赠送3天会员 → 跳转首页
   - 会员有效 → 检查隐私锁（有锁弹密码输入，无锁直接跳转）→ 首页
   - 会员过期/无会员 → 停留在欢迎页，显示开通会员选项
4. 开通会员后 → 检查隐私锁 → 首页

**欢迎页布局**：
```
┌──────────────────────────────────────┐
│                                      │
│                                      │
│           📕                         │
│         礼金簿                       │
│    记住每一份人情往来                 │
│                                      │
│                                      │
│  ┌──────────────────────────────┐   │
│  │     [ 微信一键登录 ]          │   │
│  └──────────────────────────────┘   │
│                                      │
│  ─────── 已有账号？ ────────         │
│                                      │
│  ┌──────────────────────────────┐   │  ← 无会员时显示
│  │  开通会员                     │   │
│  │  连续包月 ¥6.9/月            │   │
│  │  单月 ¥9.9/月               │   │
│  │  [ 立即开通 ]                │   │
│  └──────────────────────────────┘   │
│                                      │
│  新用户登录即享3天免费会员            │
│  兑换码 ›                            │
│                                      │
└──────────────────────────────────────┘
```

**会员过期时欢迎页**：
```
┌──────────────────────────────────────┐
│                                      │
│           📕                         │
│         礼金簿                       │
│                                      │
│    会员已过期                        │
│    续费后即可继续使用                 │
│                                      │
│  ┌──────────────────────────────┐   │
│  │  连续包月 ¥6.9/月            │   │
│  │  单月 ¥9.9/月               │   │
│  │  [ 立即续费 ]                │   │
│  └──────────────────────────────┘   │
│                                      │
│  兑换码 ›                            │
│                                      │
└──────────────────────────────────────┘
```

**欢迎页 JS 核心逻辑**：
```javascript
// 微信登录
onLogin() {
  wx.login({
    success: (res) => {
      // mock: 直接当作登录成功
      const membership = wx.getStorageSync('membership');
      if (!membership || !membership.expireDate) {
        // 新用户，赠送3天会员
        const expire = new Date();
        expire.setDate(expire.getDate() + 3);
        wx.setStorageSync('membership', {
          level: 'vip',
          planType: '新用户体验',
          expireDate: expire.toISOString().split('T')[0]
        });
        wx.setStorageSync('isNewUser', true);
      }
      this.checkAndNavigate();
    }
  });
},

// 检查会员状态并跳转
checkAndNavigate() {
  const membership = wx.getStorageSync('membership');
  if (!membership || membership.level !== 'vip') {
    this.setData({ needMembership: true });
    return;
  }
  // 检查是否过期
  const today = new Date().toISOString().split('T')[0];
  if (membership.expireDate < today) {
    this.setData({ needMembership: true, expired: true });
    return;
  }
  // 会员有效，检查隐私锁
  const privacyEnabled = wx.getStorageSync('privacyEnabled');
  if (privacyEnabled) {
    this.setData({ showPasswordModal: true });
  } else {
    wx.switchTab({ url: '/pages/index/index/index' });
  }
},

// 密码验证通过
onPasswordCorrect() {
  wx.switchTab({ url: '/pages/index/index/index' });
}
```

**关键规则：无会员 = 只能看欢迎页，无法进入首页和任何其他页面**

## 3. 隐私锁逻辑调整

隐私锁检查从"app启动时"改为"欢迎页登录验证会员后"：
- app.js 不再弹出密码锁
- 欢迎页验证会员通过后，如果隐私锁开启 → 弹密码输入
- 密码正确 → 跳转首页

## 4. app.json pages 调整

```json
"pages": [
  "pages/welcome/index",
  "pages/index/index/index",
  "pages/record/gift/index",
  "pages/search/result/index",
  "pages/record/photo/index",
  "pages/record/ocr-result/index",
  "pages/record/manual/index",
  "pages/record/voice/index",
  "pages/book/detail/index",
  "pages/calendar/index/index",
  "pages/user/index/index",
  "pages/user/privacy/index",
  "pages/user/membership/index"
]
```

pages/welcome/index 放第一个，作为启动页。

## 5. 会员体系

两种方式：
- 连续包月 ¥6.9/月（默认选中）
- 单月 ¥9.9/月

邀请机制：邀请微信好友开通会员，双方各得7天免费会员（不限次数，用wx.shareAppMessage分享，path带?inviter=xxx）

新用户：登录即享3天免费会员
非会员：无法进入app，只能看欢迎页+开通会员
兑换码：1个月/1年

## 6. 我的页面

删家庭组卡片，顺序：用户头部 → 隐私锁 → 会员卡片 → 底部链接
会员权益文字：无限簿册 · 导出PDF

## 7. 会员购买页（pages/user/membership/index）

两个套餐选项：
1. 连续包月 ¥6.9/月（默认选中，标注"省约30%"）
2. 单月 ¥9.9/月

邀请区：点"邀请好友"调wx.shareAppMessage，好友开通后双方各得7天

权益区：✓ 无限簿册 ✓ 导出PDF
兑换码区 + 底部开通按钮

## 8. 注意事项

- 配色：藏蓝#2C3E50 + 金色#D4A853
- 图标全用CSS画，不用emoji/SVG/图片
- 每个页面.json要有 {"usingComponents":{}}
- 拼单分享path带 ?inviter=xxx 参数
- 首页 onShow 里也加会员检查，过期就跳回欢迎页
