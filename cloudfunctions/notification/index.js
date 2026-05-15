const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, ...data } = event;

  try {
    switch (action) {
      case 'create': {
        const now = new Date();
        const res = await db.collection('notifications').add({
          data: {
            user_id: openid,
            title: data.title,
            event_type: data.event_type,
            event_date: data.event_date,
            event_time: data.event_time || '',
            location: data.location || '',
            description: data.description || '',
            share_img: data.share_img || '',
            created_at: now
          }
        });
        return { success: true, id: res._id };
      }

      case 'list': {
        const notifications = await db.collection('notifications')
          .where({ user_id: openid })
          .orderBy('created_at', 'desc')
          .get();
        return { success: true, notifications: notifications.data };
      }

      case 'detail': {
        const notification = await db.collection('notifications').doc(data.id).get();
        if (!notification.data || notification.data.user_id !== openid) {
          return { success: false, error: 'Not found' };
        }
        return { success: true, notification: notification.data };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};