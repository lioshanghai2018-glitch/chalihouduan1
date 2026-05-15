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
        // 查看自己生成的邀请码
        const codes = await db.collection('invite_codes')
          .where({ user_id: openid })
          .orderBy('created_at', 'desc')
          .get();
        return { success: true, codes: codes.data };
      }

      case 'generate': {
        // 生成3个邀请码
        const codes = [];
        const now = new Date();
        for (let i = 0; i < 3; i++) {
          const code = generateCode();
          const res = await db.collection('invite_codes').add({
            data: {
              user_id: openid,
              code,
              status: 'available',
              used_by: '',
              used_at: null,
              created_at: now
            }
          });
          codes.push(code);
        }
        return { success: true, codes };
      }

      case 'redeem': {
        // 兑换邀请码（复用 membership 的redeem逻辑）
        const codes = await db.collection('invite_codes')
          .where({ code: data.code, status: 'available' })
          .limit(1)
          .get();
        if (codes.data.length === 0) {
          return { success: false, error: '邀请码无效' };
        }
        const codeRecord = codes.data[0];
        await db.collection('invite_codes').doc(codeRecord._id).update({
          data: {
            status: 'used',
            used_by: openid,
            used_at: new Date()
          }
        });
        // 新用户加21天
        const now = new Date();
        const endDate = new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000);
        await db.collection('memberships').where({ user_id: openid }).update({
          data: { is_active: false }
        });
        await db.collection('memberships').add({
          data: {
            user_id: openid,
            start_date: now,
            end_date: endDate,
            source: 'invite',
            is_active: true
          }
        });
        // 邀请人加7天
        if (codeRecord.user_id) {
          const inviterMemberships = await db.collection('memberships')
            .where({ user_id: codeRecord.user_id, is_active: true })
            .limit(1)
            .get();
          let newEndDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          if (inviterMemberships.data.length > 0) {
            const inviterEnd = new Date(inviterMemberships.data[0].end_date);
            if (inviterEnd > now) {
              newEndDate = new Date(inviterEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
            }
            await db.collection('memberships').doc(inviterMemberships.data[0]._id).update({
              data: { end_date: newEndDate }
            });
          }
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

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}