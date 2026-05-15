const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, ...data } = event;

  try {
    switch (action) {
      case 'list': {
        const books = await db.collection('books')
          .where({ user_id: openid })
          .orderBy('created_at', 'desc')
          .get();
        // 计算每本簿的记录数和收礼/随礼汇总
        const booksWithStats = await Promise.all(books.data.map(async (book) => {
          const records = await db.collection('records')
            .where({ book_id: book._id })
            .get();
          let receive_total = 0;
          let give_total = 0;
          records.data.forEach(r => {
            if (r.direction === 'receive') receive_total += r.amount;
            else give_total += r.amount;
          });
          return {
            ...book,
            count: records.data.length,
            receive_total,
            give_total
          };
        }));
        return { success: true, books: booksWithStats };
      }

      case 'create': {
        const now = new Date();
        const res = await db.collection('books').add({
          data: {
            user_id: openid,
            name: data.name,
            type: data.type || 'other',
            date: data.date || '',
            record_count: 0,
            receive_total: 0,
            give_total: 0,
            created_at: now
          }
        });
        return { success: true, id: res._id };
      }

      case 'detail': {
        const book = await db.collection('books').doc(data.id).get();
        if (!book.data || book.data.user_id !== openid) {
          return { success: false, error: 'Not found' };
        }
        const records = await db.collection('records')
          .where({ book_id: data.id })
          .orderBy('date', 'desc')
          .get();
        let receive_total = 0;
        let give_total = 0;
        records.data.forEach(r => {
          if (r.direction === 'receive') receive_total += r.amount;
          else give_total += r.amount;
        });
        return {
          success: true,
          book: { ...book.data, records: records.data, receive_total, give_total }
        };
      }

      case 'update': {
        await db.collection('books').doc(data.id).update({
          data: {
            name: data.name,
            type: data.type,
            date: data.date
          }
        });
        return { success: true };
      }

      case 'delete': {
        // 先删除所有关联记录
        const records = await db.collection('records').where({ book_id: data.id }).get();
        for (const r of records.data) {
          await db.collection('records').doc(r._id).remove();
        }
        await db.collection('books').doc(data.id).remove();
        return { success: true };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};