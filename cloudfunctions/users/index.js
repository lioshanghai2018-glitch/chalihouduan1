const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, ...data } = event;

  try {
    switch (action) {
      case 'info': {
        const users = await db.collection('users').where({ openid }).limit(1).get();
        if (users.data.length > 0) {
          return { success: true, user: users.data[0] };
        }
        return { success: false, error: 'User not found' };
      }

      case 'update': {
        await db.collection('users').where({ openid }).update({
          data: {
            nickName: data.nickName || '',
            avatarUrl: data.avatarUrl || '',
            phone: data.phone || ''
          }
        });
        return { success: true };
      }

      default:
        return { success: false, error: 'Unknown action' };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
};