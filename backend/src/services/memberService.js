import ActivityRegistration from '../models/ActivityRegistration.js';
import ActivityTask from '../models/ActivityTask.js';
import Attendance from '../models/Attendance.js';
import Certificate from '../models/Certificate.js';
import Notification from '../models/Notification.js';
import Department from '../models/Department.js';
import User from '../models/User.js';

export const cleanupMemberReferences = async (memberId) => {
    await Promise.all([
        ActivityRegistration.deleteMany({ member: memberId }),
        ActivityTask.updateMany({ assignee: memberId }, { $set: { assignee: null } }),
        Attendance.deleteMany({ member: memberId }),
        Certificate.deleteMany({ member: memberId }),
        Notification.deleteMany({ recipient: memberId }),
        Department.updateMany({ leader: memberId }, { $set: { leader: null } }),
        Department.updateMany({ deputyLeader: memberId }, { $set: { deputyLeader: null } })
    ]);
};

/**
 * Tinh lai chinh xac tong diem CTXH cua thanh vien tu bang Attendance + Activity (khong bi lech khi xoa hoac huy su kien)
 */
export const recalculateMemberPoints = async (memberId) => {
    const attendances = await Attendance.find({ member: memberId, status: 'present' })
        .populate('activity', 'points status')
        .lean();

    const totalPoints = attendances.reduce((sum, item) => {
        if (!item.activity || item.activity.status === 'cancelled') return sum;
        return sum + Number(item.activity.points ?? 5);
    }, 0);

    await User.findByIdAndUpdate(memberId, { $set: { points: totalPoints } });
    return totalPoints;
};

/**
 * Dong bo 2 chieu giua User (department, clubPosition, role) va Department (leader, deputyLeader)
 */
export const syncMemberDepartmentLeadership = async ({ user, prevDepartmentId = null, prevPosition = '' }) => {
    if (!user) return;
    const userId = user._id;
    const nextDeptId = user.department ? String(user.department) : null;
    const oldDeptId = prevDepartmentId ? String(prevDepartmentId) : null;

    // 1. Go vi tri lanh dao o Ban cu neu da doi Ban hoac thoi giu chuc vu lanh dao Ban
    if (oldDeptId && (oldDeptId !== nextDeptId || !['Trưởng ban', 'Phó ban'].includes(user.clubPosition))) {
        await Department.updateOne({ _id: oldDeptId, leader: userId }, { $set: { leader: null } });
        await Department.updateOne({ _id: oldDeptId, deputyLeader: userId }, { $set: { deputyLeader: null } });
    }

    // 2. Neu tai khoan bi khoa, go vai tro lanh dao Ban hien tai
    if (user.status === 'locked' && nextDeptId) {
        await Department.updateOne({ _id: nextDeptId, leader: userId }, { $set: { leader: null } });
        await Department.updateOne({ _id: nextDeptId, deputyLeader: userId }, { $set: { deputyLeader: null } });
        return;
    }

    // 3. Gan vao Ban moi neu giu chuc vu Truong ban / Pho ban
    if (nextDeptId) {
        if (user.clubPosition === 'Trưởng ban') {
            const dept = await Department.findById(nextDeptId);
            if (dept) {
                if (dept.leader && String(dept.leader) !== String(userId)) {
                    await User.updateOne(
                        { _id: dept.leader, clubPosition: 'Trưởng ban', role: { $ne: 'admin' } },
                        { $set: { clubPosition: 'Thành viên chính thức', role: 'member' } }
                    );
                }
                dept.leader = userId;
                if (String(dept.deputyLeader) === String(userId)) dept.deputyLeader = null;
                await dept.save();
            }
            if (user.role === 'member') {
                user.role = 'board_leader';
                await user.save();
            }
        } else if (user.clubPosition === 'Phó ban') {
            const dept = await Department.findById(nextDeptId);
            if (dept) {
                if (dept.deputyLeader && String(dept.deputyLeader) !== String(userId)) {
                    await User.updateOne(
                        { _id: dept.deputyLeader, clubPosition: 'Phó ban', role: { $ne: 'admin' } },
                        { $set: { clubPosition: 'Thành viên chính thức' } }
                    );
                }
                dept.deputyLeader = userId;
                if (String(dept.leader) === String(userId)) dept.leader = null;
                await dept.save();
            }
        } else if (prevPosition === 'Trưởng ban' && user.role === 'board_leader') {
            user.role = 'member';
            await user.save();
        }
    }
};
