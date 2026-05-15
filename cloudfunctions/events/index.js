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
        // 按月份查询
        let query = db.collection('events').where({ user_id: openid });
        if (data.month) {
          const [year, month] = data.month.split('-');
          const startDate = `${data.month}-01`;
          const endDate = `${data.month}-31`;
          query = query.where({
            event_date: db.command.gte(startDate).and(db.command.lte(endDate))
          });
        }
        const events = await query.orderBy('event_date', 'asc').get();
        return { success: true, events: events.data };
      }

      case 'upcoming': {
        // 查询最近30天的宴席
        const now = new Date();
        const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        const startDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const endDate = `${thirtyDaysLater.getFullYear()}-${String(thirtyDaysLater.getMonth() + 1).padStart(2, '0')}-${String(thirtyDaysLater.getDate()).padStart(2, '0')}`;
        const events = await db.collection('events')
          .where({
            user_id: openid,
            event_date: db.command.gte(startDate).and(db.command.lte(endDate))
          })
          .orderBy('event_date', 'asc')
          .get();
        return { success: true, events: events.data };
      }

      case 'create': {
        const now = new Date();
        const res = await db.collection('events').add({
          data: {
            user_id: openid,
            name: data.name,
            event_type: data.event_type || 'other',
            event_date: data.event_date,
            event_time: data.event_time || '',
            location: data.location || '',
            description: data.description || '',
            created_at: now
          }
        });
        return { success: true, id: res._id };
      }

      case 'delete': {
        await db.collection('events').doc(data.id).remove();
        return { success: true };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};