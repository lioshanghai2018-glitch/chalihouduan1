Page({
  data: {
    receiveTotal: '0',
    receiveCount: 0,
    giveTotal: '0',
    giveCount: 0,
    balance: 0,
    balanceAbs: '0',
    keyword: '',
    persons: [],
    filteredPersons: [],
    showDetail: false,
    currentPerson: {}
  },

  onLoad() {
    this.loadData();
  },

  async loadData() {
    try {
      const db = wx.cloud.database();
      const res = await db.collection('records').get();
      this.processRecords(res.data);
    } catch (err) {
      console.error('loadData error:', err);
      this.loadDemoData();
    }
  },

  loadDemoData() {
    const records = [
      { id: 1, name: '赵六', direction: 'receive', amount: 500, event: '张伟乔迁宴', date: '2026-04-15' },
      { id: 2, name: '赵六', direction: 'receive', amount: 800, event: '王芳和李明婚礼', date: '2026-03-15' },
      { id: 3, name: '李婷', direction: 'receive', amount: 900, event: '张伟乔迁宴', date: '2026-04-15' },
      { id: 4, name: '李婷', direction: 'give', amount: 200, event: '王芳和李明婚礼', date: '2026-05-14' },
      { id: 5, name: '李婷', direction: 'give', amount: 1000, event: '陈七满月酒', date: '2026-05-14' },
      { id: 6, name: '陈七', direction: 'receive', amount: 400, event: '张伟乔迁宴', date: '2026-04-15' },
      { id: 7, name: '陈七', direction: 'receive', amount: 363, event: '王芳和李明婚礼', date: '2026-03-15' },
      { id: 8, name: '王五', direction: 'receive', amount: 320, event: '张伟乔迁宴', date: '2026-04-15' },
      { id: 9, name: '王五', direction: 'receive', amount: 300, event: '王芳和李明婚礼', date: '2026-03-15' },
      { id: 10, name: '张伟', direction: 'receive', amount: 600, event: '陈七满月酒', date: '2026-05-10' },
      { id: 11, name: '张伟', direction: 'give', amount: 200, event: '王芳和李明婚礼', date: '2026-03-15' },
      { id: 12, name: '刘芳', direction: 'receive', amount: 500, event: '张伟乔迁宴', date: '2026-04-15' },
      { id: 13, name: '刘芳', direction: 'give', amount: 800, event: '陈七满月酒', date: '2026-05-14' },
      { id: 14, name: '周明', direction: 'give', amount: 500, event: '王芳和李明婚礼', date: '2026-03-15' },
      { id: 15, name: '周明', direction: 'give', amount: 500, event: '陈七满月酒', date: '2026-05-14' }
    ];
    this.processRecords(records);
  },

  processRecords(records) {
    let totalReceive = 0, totalGive = 0;
    let countReceive = 0, countGive = 0;
    let personMap = {};

    records.forEach(r => {
      const amount = r.amount || 0;
      if (r.direction === 'receive') {
        totalReceive += amount;
        countReceive++;
      } else {
        totalGive += amount;
        countGive++;
      }
      if (!personMap[r.name]) {
        personMap[r.name] = {
          name: r.name,
          receiveTotal: 0, giveTotal: 0,
          receiveCount: 0, giveCount: 0,
          balance: 0, balanceAbs: '0',
          records: []
        };
      }
      const p = personMap[r.name];
      if (r.direction === 'receive') {
        p.receiveTotal += amount;
        p.receiveCount++;
      } else {
        p.giveTotal += amount;
        p.giveCount++;
      }
      p.records.push({
        ...r,
        dateStr: r.date ? r.date.substring(5).replace('-', '/') : ''
      });
    });

    const persons = Object.values(personMap).map(p => {
      p.balance = p.receiveTotal - p.giveTotal;
      p.balanceAbs = Math.abs(p.balance).toLocaleString();
      p.receiveTotal = p.receiveTotal.toLocaleString();
      p.giveTotal = p.giveTotal.toLocaleString();
      p.records.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return p;
    }).sort((a, b) => b.balance - a.balance);

    const balance = totalReceive - totalGive;
    this.setData({
      receiveTotal: totalReceive.toLocaleString(),
      receiveCount: countReceive,
      giveTotal: totalGive.toLocaleString(),
      giveCount: countGive,
      balance,
      balanceAbs: Math.abs(balance).toLocaleString(),
      persons,
      filteredPersons: persons
    });
  },

  onSearch(e) {
    const keyword = e.detail.value.trim();
    this.setData({ keyword });
    if (!keyword) {
      this.setData({ filteredPersons: this.data.persons });
      return;
    }
    const filtered = this.data.persons.filter(p => p.name.includes(keyword));
    this.setData({ filteredPersons: filtered });
  },

  onPersonTap(e) {
    const name = e.currentTarget.dataset.name;
    const person = this.data.persons.find(p => p.name === name);
    if (person) {
      this.setData({ showDetail: true, currentPerson: person });
    }
  },

  closeDetail() {
    this.setData({ showDetail: false });
  }
});