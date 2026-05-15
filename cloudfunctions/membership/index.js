const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  const db = cloud.database();
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const { action, ...data } = event;

  try {
    switch (action) {
      case 'check': {
        const memberships = await db.collection('memberships')
          .where({ user_id: openid, is_active: true })
          .orderBy('end_date', 'desc')
          .limit(1)
          .get();
        if (memberships.data.length === 0) {
          return { success: true, status: 'none', days_left: 0 };
        }
        const membership = memberships.data[0];
        const now = new Date();
        const endDate = new Date(membership.end_date);
        if (endDate < now) {
          await db.collection('memberships').doc(membership._id).update({ data: { is_active: false } });
          return { success: true, status: 'expired', days_left: 0 };
        }
        const daysLeft = Math.ceil((endDate - now) / (24 * 60 * 60 * 1000));
        return {
          success: true,
          status: 'active',
          source: membership.source,
          days_left: daysLeft,
          end_date: membership.end_date
        };
      }

      case 'subscribe': {
        // 开通会员 - 1个月
        const now = new Date();
        const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
        // 先停用旧会员
        await db.collection('memberships').where({ user_id: openid }).update({
          data: { is_active: false }
        });
        await db.collection('memberships').add({
          data: {
            user_id: openid,
            start_date: now,
            end_date: endDate,
            source: 'purchase',
            is_active: true
          }
        });
        return { success: true };
      }

      case 'redeem': {
        // 兑换邀请码
        const codes = await db.collection('invite_codes')
          .where({ code: data.code, status: 'available' })
          .limit(1)
          .get();
        if (codes.data.length === 0) {
          return { success: false, error: '邀请码无效' };
        }
        const codeRecord = codes.data[0];
        // 标记为已用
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