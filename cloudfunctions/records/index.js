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
        const records = await db.collection('records')
          .where({ user_id: openid, book_id: data.book_id })
          .orderBy('date', 'desc')
          .get();
        return { success: true, records: records.data };
      }

      case 'add': {
        const now = new Date();
        const res = await db.collection('records').add({
          data: {
            user_id: openid,
            book_id: data.book_id,
            name: data.name,
            direction: data.direction,
            amount: parseFloat(data.amount),
            note: data.note || '',
            event_id: data.event_id || '',
            date: data.date || '',
            created_at: now
          }
        });
        // 更新簿的统计
        const records = await db.collection('records').where({ book_id: data.book_id }).get();
        let receive_total = 0;
        let give_total = 0;
        records.data.forEach(r => {
          if (r.direction === 'receive') receive_total += r.amount;
          else give_total += r.amount;
        });
        await db.collection('books').doc(data.book_id).update({
          data: {
            record_count: records.data.length,
            receive_total,
            give_total
          }
        });
        return { success: true, id: res._id };
      }

      case 'byPerson': {
        // 跨簿查询某人的所有往来记录
        const records = await db.collection('records')
          .where({ user_id: openid, name: data.name })
          .orderBy('date', 'desc')
          .get();
        return { success: true, records: records.data };
      }

      case 'overview': {
        // 汇总某人所有簿的收礼/随礼/差额
        let receive_total = 0;
        let give_total = 0;
        if (data.name) {
          const records = await db.collection('records')
            .where({ user_id: openid, name: data.name })
            .get();
          records.data.forEach(r => {
            if (r.direction === 'receive') receive_total += r.amount;
            else give_total += r.amount;
          });
        } else {
          const allRecords = await db.collection('records').where({ user_id: openid }).get();
          allRecords.data.forEach(r => {
            if (r.direction === 'receive') receive_total += r.amount;
            else give_total += r.amount;
          });
        }
        return {
          success: true,
          receive_total,
          give_total,
          balance: give_total - receive_total
        };
      }

      case 'update': {
        await db.collection('records').doc(data.id).update({
          data: {
            name: data.name,
            direction: data.direction,
            amount: parseFloat(data.amount),
            note: data.note,
            date: data.date
          }
        });
        return { success: true };
      }

      case 'delete': {
        const record = await db.collection('records').doc(data.id).get();
        if (record.data) {
          await db.collection('records').doc(data.id).remove();
          // 更新簿统计
          const records = await db.collection('records').where({ book_id: record.data.book_id }).get();
          let receive_total = 0;
          let give_total = 0;
          records.data.forEach(r => {
            if (r.direction === 'receive') receive_total += r.amount;
            else give_total += r.amount;
          });
          await db.collection('books').doc(record.data.book_id).update({
            data: {
              record_count: records.data.length,
              receive_total,
              give_total
            }
          });
        }
        return { success: true };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};