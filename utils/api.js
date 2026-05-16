const call = (name, action, data = {}, extra = {}) => wx.cloud.callFunction({ name, data: { action, data, ...extra } }).then(res => res.result);

module.exports = {
  login: () => call('login', 'login'),
  getUserInfo: () => call('users', 'info'),
  getMembershipStatus: () => call('membership', 'check'),
  redeem: (code) => call('membership', 'redeem', { code }),
  subscribe: () => call('membership', 'subscribe'),
  getInviteCodes: () => call('invite', 'list'),
  generateInviteCodes: () => call('invite', 'generate'),
  claimInviteReward: (code) => call('invite', 'redeem', { code }),
  getBookList: () => call('books', 'list'),
  createBook: (data) => call('books', 'create', data),
  getBookDetail: (id) => call('books', 'detail', {}, { bookId: id }),
  deleteBook: (id) => call('books', 'delete', {}, { bookId: id }),
  createRecord: (data) => call('records', 'add', data),
  batchCreate: (items) => Promise.all(items.map(item => call('records', 'add', item))),
  updateRecord: (data) => call('records', 'update', data, { recordId: data.id }),
  deleteRecord: (id, bookId) => call('records', 'delete', { bookId }, { recordId: id }),
  updateBook: (data) => call('books', 'update', data, { bookId: data.id }),
  searchRecord: (name) => call('records', 'byPerson', {}, { name }),
  getSummary: (name) => call('records', 'byPerson', {}, { name }),
  getUpcoming: () => call('events', 'upcoming'),
  getEventsByMonth: (month) => {
    const [year, m] = month.split('-')
    return call('events', 'byMonth', { year: parseInt(year), month: parseInt(m) })
  },
  createEvent: (data) => call('events', 'create', data),
  deleteEvent: (id) => call('events', 'delete', {}, { eventId: id }),
  getEvent: (id) => call('events', 'detail', {}, { eventId: id }),
  getOverview: () => call('records', 'overview'),
  listRecords: () => call('records', 'list'),
  createInvitation: (data) => call('notification', 'create', data),
  getInvitation: (id) => call('notification', 'detail', { id }),
  acceptInvitation: (id) => call('notification', 'accept', { id }),
};