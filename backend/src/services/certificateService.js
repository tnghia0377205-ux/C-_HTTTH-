import Activity from '../models/Activity.js';
import Attendance from '../models/Attendance.js';

/**
 * Tinh thong ke tham gia cho danh sach thanh vien chi voi 2 truy van DB (khong bi N+1)
 * va chi tinh cac hoat dong dien ra tu luc thanh vien duoc duyet/tao tai khoan tro di.
 */
export const calculateParticipationBatch = async (members = []) => {
    const now = new Date();
    const endedActivities = await Activity.find({
        status: { $ne: 'cancelled' },
        endTime: { $lte: now }
    })
        .select('_id startTime points')
        .lean();

    const memberIds = members.map((m) => m._id);
    const activityIds = endedActivities.map((a) => a._id);

    const attendanceRows = (memberIds.length > 0 && activityIds.length > 0)
        ? await Attendance.find({
            member: { $in: memberIds },
            activity: { $in: activityIds },
            status: 'present'
        })
            .select('member activity')
            .lean()
        : [];

    const activityMap = new Map(endedActivities.map((a) => [String(a._id), a]));
    const attendedByMember = new Map();

    for (const row of attendanceRows) {
        const key = String(row.member);
        if (!attendedByMember.has(key)) attendedByMember.set(key, []);
        attendedByMember.get(key).push(String(row.activity));
    }

    const statsByMember = new Map();
    for (const m of members) {
        const joinDate = new Date(m.approvedAt || m.createdAt || 0);
        const eligiblePool = endedActivities.filter((a) => new Date(a.startTime) >= joinDate);
        const eligibleIds = new Set(eligiblePool.map((a) => String(a._id)));

        const memberAttendedIds = (attendedByMember.get(String(m._id)) || []);
        const validAttended = memberAttendedIds.filter((aid) => eligibleIds.has(aid));
        // Neu co diem danh truoc ngay approvedAt (du lieu cu), van tinh tren tong chung
        const useAll = memberAttendedIds.length > validAttended.length && eligiblePool.length === 0;
        const totalActivities = useAll ? endedActivities.length : eligiblePool.length;
        const attendedActivities = useAll ? memberAttendedIds.length : validAttended.length;

        const participationRate = totalActivities > 0
            ? Math.round((attendedActivities / totalActivities) * 10000) / 100
            : 0;
        const eligible = totalActivities > 0 && attendedActivities * 2 >= totalActivities;
        const totalPoints = memberAttendedIds.reduce((sum, aid) => sum + Number(activityMap.get(aid)?.points || 5), 0);

        statsByMember.set(String(m._id), {
            totalActivities,
            attendedActivities,
            participationRate,
            eligible,
            totalPoints
        });
    }

    return {
        totalEndedActivities: endedActivities.length,
        statsByMember
    };
};
