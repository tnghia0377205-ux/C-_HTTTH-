import User from '../models/User.js';
import Department from '../models/Department.js';
import Activity from '../models/Activity.js';
import ActivityRegistration from '../models/ActivityRegistration.js';
import Attendance from '../models/Attendance.js';
import Certificate from '../models/Certificate.js';
import Post from '../models/Post.js';
import Recruitment from '../models/Recruitment.js';
import FinanceTransaction from '../models/FinanceTransaction.js';
import { calculateParticipationBatch } from '../services/certificateService.js';

export const getDashboardStats = async (req, res) => {
    try {
        const now = new Date();
        const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

        const [
            totalMembers,
            activeMembers,
            pendingMembers,
            totalDepartments,
            allActivities,
            totalAttendances,
            totalRegistrations,
            issuedCertificates,
            pendingRecruitments,
            totalPosts,
            deptCounts,
            monthlyAttendance,
            topActiveRaw,
            upcomingEventsRaw,
            financeTotals
        ] = await Promise.all([
            User.countDocuments({ role: { $in: ['member', 'board_leader'] }, status: { $ne: 'pending' } }),
            User.countDocuments({ role: { $in: ['member', 'board_leader'] }, status: 'active' }),
            User.countDocuments({ role: { $in: ['member', 'board_leader'] }, status: 'pending' }),
            Department.countDocuments({ isActive: true }),
            Activity.find().select('title location startTime endTime status points maxParticipants').lean(),
            Attendance.countDocuments({ status: 'present' }),
            ActivityRegistration.countDocuments({ status: 'registered' }),
            Certificate.countDocuments(),
            Recruitment.countDocuments({ status: 'pending' }),
            Post.countDocuments(),
            User.aggregate([
                { $match: { status: 'active', role: { $in: ['member', 'board_leader'] } } },
                { $group: { _id: '$department', count: { $sum: 1 } } }
            ]),
            Attendance.aggregate([
                { $match: { checkedAt: { $gte: sixMonthsAgo } } },
                {
                    $group: {
                        _id: { year: { $year: '$checkedAt' }, month: { $month: '$checkedAt' } },
                        count: { $sum: 1 }
                    }
                },
                { $sort: { '_id.year': 1, '_id.month': 1 } }
            ]),
            Attendance.aggregate([
                { $group: { _id: '$member', attendedCount: { $sum: 1 } } },
                { $sort: { attendedCount: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: 'users',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'user'
                    }
                },
                { $unwind: '$user' },
                {
                    $project: {
                        _id: 1,
                        attendedCount: 1,
                        fullName: '$user.fullName',
                        clubPosition: '$user.clubPosition',
                        points: '$user.points'
                    }
                }
            ]),
            Activity.find({ status: { $ne: 'cancelled' }, endTime: { $gte: now } })
                .sort({ startTime: 1 })
                .limit(5)
                .populate('organizerDepartment', 'name code color')
                .lean(),
            FinanceTransaction.aggregate([
                { $group: { _id: '$type', total: { $sum: '$amount' } } }
            ])
        ]);

        const totalIncome = financeTotals.find((f) => f._id === 'income')?.total || 0;
        const totalExpense = financeTotals.find((f) => f._id === 'expense')?.total || 0;
        const fundBalance = totalIncome - totalExpense;

        const upcomingActivities = allActivities.filter((a) => a.status !== 'cancelled' && now < new Date(a.startTime)).length;
        const ongoingActivities = allActivities.filter((a) => a.status !== 'cancelled' && now >= new Date(a.startTime) && now <= new Date(a.endTime)).length;
        const completedActivities = allActivities.filter((a) => a.status !== 'cancelled' && now > new Date(a.endTime)).length;

        const departments = await Department.find({ isActive: true }).select('name code color').lean();
        const deptCountMap = new Map(deptCounts.map((d) => [String(d._id || 'unassigned'), d.count]));
        const membersByDepartment = departments.map((d) => ({
            name: d.name,
            code: d.code,
            color: d.color || '#087bd4',
            count: deptCountMap.get(String(d._id)) || 0
        }));
        const unassignedCount = deptCountMap.get('unassigned') || 0;
        if (unassignedCount > 0) {
            membersByDepartment.push({ name: 'Chưa phân Ban', code: 'NONE', color: '#94a3b8', count: unassignedCount });
        }

        const attendanceChart = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const yr = d.getFullYear();
            const mo = d.getMonth() + 1;
            const found = monthlyAttendance.find((m) => m._id.year === yr && m._id.month === mo);
            attendanceChart.push({
                label: `T${mo}/${yr}`,
                attendances: found?.count || 0
            });
        }

        // Thong ke rieng cho thanh vien
        let myStats = null;
        if (req.user.role !== 'admin') {
            const currentUser = await User.findById(req.user.id).select('approvedAt createdAt points').lean();
            const [myRegistrations, myCertData, myCertDoc] = await Promise.all([
                ActivityRegistration.countDocuments({ member: req.user.id, status: 'registered' }),
                currentUser ? calculateParticipationBatch([currentUser]) : null,
                Certificate.findOne({ member: req.user.id }).select('certificateCode').lean()
            ]);
            const mStat = myCertData?.statsByMember.get(String(req.user.id)) || {};
            myStats = {
                myRegistrations,
                myAttendances: mStat.attendedActivities || 0,
                myParticipationRate: mStat.participationRate || 0,
                myEligible: Boolean(mStat.eligible),
                myPoints: currentUser?.points || mStat.totalPoints || 0,
                certificateCode: myCertDoc?.certificateCode || null
            };
        }

        return res.json({
            success: true,
            summary: {
                totalMembers,
                activeMembers,
                pendingMembers,
                totalDepartments,
                totalActivities: allActivities.length,
                upcomingActivities,
                ongoingActivities,
                completedActivities,
                totalAttendances,
                totalRegistrations,
                issuedCertificates,
                pendingRecruitments,
                totalPosts,
                fundBalance
            },
            charts: {
                membersByDepartment,
                attendanceChart
            },
            topMembers: topActiveRaw,
            upcomingEvents: upcomingEventsRaw,
            myStats
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
