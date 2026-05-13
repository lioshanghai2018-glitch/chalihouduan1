const API_BASE = 'http://localhost:5000/api';

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: API_BASE + url,
      method: method,
      data: data,
      header: {
        'content-type': 'application/json',
        'X-User-Id': 1  // 开发阶段固定使用userId=1（种子数据用户）
      },
      success: res => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(res.data);
        }
      },
      fail: err => reject(err)
    });
  });
}

module.exports = {
  login: (code) => request('/user/login', 'POST', { code }),
  getUserInfo: () => request('/user/info', 'GET'),
  getMembershipStatus: () => request('/membership/status', 'GET'),
  redeem: (code) => request('/membership/redeem', 'POST', { code }),
  subscribe: () => request('/membership/subscribe', 'POST'),
  getInviteCodes: () => request('/membership/invite-codes', 'GET'),
  claimInviteReward: (code) => request('/membership/claim-invite-reward', 'POST', { code }),
  getBookList: () => request('/book/list', 'GET'),
  createBook: (data) => request('/book/create', 'POST', data),
  getBookDetail: (id) => request('/book/detail', 'GET', { id }),
  deleteBook: (id) => request('/book/delete', 'DELETE', { id }),
  createRecord: (data) => request('/record/create', 'POST', data),
  batchCreate: (items) => request('/record/batch', 'POST', { items }),
  updateRecord: (data) => request('/record/update', 'PUT', data),
  deleteRecord: (id) => request('/record/delete', 'DELETE', { id }),
  searchRecord: (name) => request('/record/search', 'GET', { name }),
  getSummary: (name) => request('/record/summary', 'GET', { name }),
  getUpcoming: () => request('/event/upcoming', 'GET'),
  getEventsByMonth: (month) => request('/event/list', 'GET', { month }),
  createEvent: (data) => request('/event/create', 'POST', data),
  deleteEvent: (id) => request('/event/delete', 'DELETE', { id }),
  getOverview: () => request('/overview', 'GET'),
  createInvitation: (data) => request('/invitation/create', 'POST', data),
  getInvitation: (id) => request('/invitation/detail', 'GET', { id }),
  acceptInvitation: (id) => request('/invitation/accept', 'POST', { invitation_id: id }),
};
