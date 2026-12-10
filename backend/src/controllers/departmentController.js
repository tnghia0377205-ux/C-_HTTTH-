import mongoose from 'mongoose';
import Department from '../models/Department.js';
import ActivityTask from '../models/ActivityTask.js';
import FinanceTransaction from '../models/FinanceTransaction.js';
import User from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { syncMemberDepartmentLeadership } from '../services/memberService.js';

const syncDepartmentAssignedLeaders = async (dept, prevLeaderId = null, prevDeputyId = null) => {
    const deptId = dept._id;
    const nextLeaderId = dept.leader ? String(dept.leader) : null;
    const nextDeputyId = dept.deputyLeader ? String(dept.deputyLeader) : null;

    if (prevLeaderId && String(prevLeaderId) !== nextLeaderId) {
        await User.updateOne(
            { _id: prevLeaderId, department: deptId, clubPosition: 'Trưởng ban', role: { $ne: 'admin' } },
            { $set: { clubPosition: 'Thành viên chính thức', role: 'member' } }
        );
    }
    if (prevDeputyId && String(prevDeputyId) !== nextDeputyId) {
        await User.updateOne(
            { _id: prevDeputyId, department: deptId, clubPosition: 'Phó ban', role: { $ne: 'admin' } },
            { $set: { clubPosition: 'Thành viên chính thức' } }
        );
    }

    if (nextLeaderId) {
        const leaderUser = await User.findById(nextLeaderId);
        if (leaderUser) {
            leaderUser.department = deptId;
            if (leaderUser.role !== 'admin') {
                leaderUser.clubPosition = 'Trưởng ban';
                if (leaderUser.role === 'member') leaderUser.role = 'board_leader';
            }
            await leaderUser.save();
        }
    }
    if (nextDeputyId && nextDeputyId !== nextLeaderId) {
        await User.updateOne(
            { _id: nextDeputyId, role: { $ne: 'admin' } },
            { $set: { department: deptId, clubPosition: 'Phó ban' } }
        );
        await User.updateOne(
            { _id: nextDeputyId, role: 'admin' },
            { $set: { department: deptId } }
        );
    }
};

export const getDepartments = async (req, res) => {
    try {
        const departments = await Department.find()
            .populate('leader', 'fullName email studentId')
            .populate('deputyLeader', 'fullName email studentId')
            .sort({ createdAt: 1 })
            .lean();

        const counts = await User.aggregate([
            { $match: { department: { $ne: null }, status: { $ne: 'pending' } } },
            { $group: { _id: '$department', memberCount: { $sum: 1 } } }
        ]);
        const countMap = new Map(counts.map((c) => [String(c._id), c.memberCount]));

        const enriched = departments.map((dept) => ({
            ...dept,
            memberCount: countMap.get(String(dept._id)) || 0
        }));

        return res.json({ success: true, departments: enriched });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const getDepartmentById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Mã Ban không hợp lệ.' });
        }

        const department = await Department.findById(req.params.id)
            .populate('leader', 'fullName email studentId')
            .populate('deputyLeader', 'fullName email studentId')
            .lean();

        if (!department) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy Ban / Nhóm.' });
        }

        const members = await User.find({ department: department._id })
            .select('fullName email studentId phone faculty clubPosition role status points qrCode')
            .sort({ fullName: 1 })
            .lean();

        return res.json({ success: true, department, members });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const createDepartment = async (req, res) => {
    try {
        const { name, code, description = '', color = '#087bd4', leader = null, deputyLeader = null } = req.body;
        if (!name?.trim() || !code?.trim()) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ tên và mã Ban.' });
        }

        const dept = await Department.create({
            name: name.trim(),
            code: code.trim().toUpperCase(),
            description: description.trim(),
            color,
            leader: leader || null,
            deputyLeader: deputyLeader && deputyLeader !== leader ? deputyLeader : null
        });

        await syncDepartmentAssignedLeaders(dept);
        await dept.populate('leader deputyLeader', 'fullName email');

        await recordAudit({
            req,
            action: 'CREATE_DEPARTMENT',
            targetType: 'Department',
            targetId: dept._id,
            details: `Tạo Ban / Nhóm mới: ${dept.name} (${dept.code})`
        });

        return res.status(201).json({ success: true, message: 'Tạo Ban / Nhóm thành công.', department: dept });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Tên hoặc mã Ban đã tồn tại.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const updateDepartment = async (req, res) => {
    try {
        const { name, code, description, color, leader, deputyLeader, isActive } = req.body;
        const dept = await Department.findById(req.params.id);
        if (!dept) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy Ban / Nhóm.' });
        }

        const prevLeader = dept.leader;
        const prevDeputy = dept.deputyLeader;

        if (name?.trim()) dept.name = name.trim();
        if (code?.trim()) dept.code = code.trim().toUpperCase();
        if (description !== undefined) dept.description = String(description).trim();
        if (color !== undefined) dept.color = color;
        if (leader !== undefined) dept.leader = leader || null;
        if (deputyLeader !== undefined) {
            dept.deputyLeader = deputyLeader && deputyLeader !== (leader ?? dept.leader) ? deputyLeader : null;
        }
        if (isActive !== undefined) dept.isActive = Boolean(isActive);

        await dept.save();
        await syncDepartmentAssignedLeaders(dept, prevLeader, prevDeputy);
        await dept.populate('leader deputyLeader', 'fullName email');

        await recordAudit({
            req,
            action: 'UPDATE_DEPARTMENT',
            targetType: 'Department',
            targetId: dept._id,
            details: `Cập nhật Ban ${dept.name} (${dept.code})`
        });

        return res.json({ success: true, message: 'Cập nhật Ban / Nhóm thành công.', department: dept });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Tên hoặc mã Ban bị trùng.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteDepartment = async (req, res) => {
    try {
        const dept = await Department.findByIdAndDelete(req.params.id);
        if (!dept) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy Ban / Nhóm.' });
        }

        await Promise.all([
            User.updateMany(
                { department: dept._id, role: 'admin' },
                { $set: { department: null } }
            ),
            User.updateMany(
                { department: dept._id, role: { $ne: 'admin' } },
                { $set: { department: null, clubPosition: 'Thành viên chính thức', role: 'member' } }
            ),
            ActivityTask.updateMany({ department: dept._id }, { $set: { department: null } }),
            FinanceTransaction.updateMany({ department: dept._id }, { $set: { department: null } })
        ]);

        await recordAudit({
            req,
            action: 'DELETE_DEPARTMENT',
            targetType: 'Department',
            targetId: dept._id,
            details: `Xóa Ban ${dept.name} (${dept.code}) và gỡ phân bổ thành viên liên quan`
        });

        return res.json({ success: true, message: 'Đã xóa Ban / Nhóm thành công.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const assignMemberToDepartment = async (req, res) => {
    try {
        const { memberId, clubPosition = 'Thành viên chính thức', role } = req.body;
        const dept = await Department.findById(req.params.id);
        if (!dept) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy Ban / Nhóm.' });
        }

        const isAdmin = req.user.role === 'admin';
        if (!isAdmin && String(req.user.department) !== String(dept._id)) {
            return res.status(403).json({
                success: false,
                message: 'Trưởng ban chỉ có quyền điều phối thành viên trong Ban mình phụ trách.'
            });
        }

        const member = await User.findById(memberId);
        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên.' });
        }

        if (!isAdmin && member.role === 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Không có quyền thay đổi phân công của tài khoản Quản trị viên.'
            });
        }

        const prevDeptId = member.department;
        const prevPosition = member.clubPosition;

        member.department = dept._id;
        if (member.role !== 'admin') {
            if (!isAdmin && ['Ban Chủ nhiệm', 'Trưởng ban'].includes(clubPosition)) {
                return res.status(403).json({
                    success: false,
                    message: 'Chỉ Ban Chủ nhiệm (Quản trị viên) mới có quyền bổ nhiệm chức vụ này.'
                });
            }
            member.clubPosition = clubPosition;
            if (isAdmin && role && ['member', 'board_leader'].includes(role)) {
                member.role = role;
            }
        }
        await member.save();

        await syncMemberDepartmentLeadership({ user: member, prevDepartmentId: prevDeptId, prevPosition });
        await member.populate('department', 'name code color');

        await recordAudit({
            req,
            action: 'ASSIGN_DEPARTMENT_MEMBER',
            targetType: 'Department',
            targetId: dept._id,
            details: `Điều phối ${member.fullName} vào ${dept.name} (${clubPosition})`
        });

        return res.json({ success: true, message: 'Phân bổ thành viên vào Ban thành công.', member });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
