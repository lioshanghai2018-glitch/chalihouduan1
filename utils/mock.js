const books = [
  { id: 1, type: 'wedding', title: '结婚簿', date: '2024-03-15', location: '和业柏华小区', count: 38, total: 18600, direction: 'receive' },
  { id: 2, type: 'move', title: '搬迁簿', date: '2025-06-20', location: '祥和家园', count: 25, total: 12500, direction: 'receive' },
  { id: 3, type: 'give', title: '随礼记录', date: '', location: '', count: 12, total: 6800, direction: 'give' }
];

const records = [
  { id: 1, bookId: 1, name: '张三', amount: 500, remark: '同事', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 2, bookId: 1, name: '李四', amount: 300, remark: '邻居', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 3, bookId: 1, name: '王五', amount: 1000, remark: '亲戚', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 4, bookId: 1, name: '赵六', amount: 200, remark: '', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 5, bookId: 1, name: '孙七', amount: 600, remark: '朋友', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 6, bookId: 1, name: '周八', amount: 800, remark: '同事', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 7, bookId: 1, name: '吴九', amount: 500, remark: '', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 8, bookId: 1, name: '郑十', amount: 300, remark: '邻居', date: '2024-03-15', direction: 'in', banquetId: 1 },
  { id: 9, bookId: 2, name: '张三', amount: 300, remark: '', date: '2025-06-20', direction: 'in', banquetId: 2 },
  { id: 10, bookId: 2, name: '李四', amount: 500, remark: '同事', date: '2025-06-20', direction: 'in', banquetId: 2 },
  { id: 11, bookId: 2, name: '王五', amount: 200, remark: '', date: '2025-06-20', direction: 'in', banquetId: 2 },
  { id: 12, bookId: 2, name: '钱十一', amount: 600, remark: '朋友', date: '2025-06-20', direction: 'in', banquetId: 2 },
  { id: 13, bookId: 3, name: '张三', amount: 200, remark: '升学', date: '2026-01-08', direction: 'out', banquetId: 3 },
  { id: 14, bookId: 3, name: '钱十一', amount: 500, remark: '结婚', date: '2025-12-01', direction: 'out', banquetId: 3 },
  { id: 15, bookId: 3, name: '孙七', amount: 300, remark: '搬迁', date: '2025-09-10', direction: 'out', banquetId: 3 }
];

const calendars = [
  { id: 1, name: '李四', type: 'move', date: '2026-06-15', time: '11:00', location: '古城区', relatedName: '李四' },
  { id: 2, name: '王五', type: 'baby', date: '2026-06-22', time: '12:30', location: '玉龙县', relatedName: '王五' },
  { id: 3, name: '赵六', type: 'wedding', date: '2026-07-05', time: '18:00', location: '束河古镇', relatedName: '赵六' }
];

const typeMap = {
  wedding: '结婚',
  move: '搬迁',
  college: '升学',
  baby: '满月',
  other: '其他'
};

const nameHistory = ['张三', '李四', '王五', '赵六', '孙七', '周八', '吴九', '郑十', '钱十一'];

// 用户会员状态
const userStatus = {
  isVip: false,
  planType: '',
  expireDate: '',
  ocrUsed: 1,
  ocrLimit: 3,
  voiceUsed: 2,
  voiceLimit: 5,
  privacyEnabled: false,
  privacyPassword: '',
  familyMembers: ['我', '老公', '妈妈'],
  isNewUser: true
};

module.exports = { books, records, calendars, typeMap, nameHistory, userStatus };
