import mongoose from 'mongoose';
import User from '../models/User.js';
import Certificate from '../models/Certificate.js';
import { calculateParticipationBatch } from '../services/certificateService.js';
import { generateQrDataUrl } from '../services/qrService.js';
import { recordAudit, notifyUsers } from '../services/auditService.js';

export const getCertificateSummary = async (req, res) => {
    try {
        const members = await User.find({
            role: { $in: ['member', 'board_leader'] },
            status: 'active'
        })
            .select('fullName email studentId clubPosition approvedAt createdAt department points')
            .populate('department', 'name code')
            .lean();

        const certificates = await Certificate.find({
            member: { $in: members.map((m) => m._id) }
        }).lean();

        const certificateMap = new Map(certificates.map((c) => [String(c.member), c]));
        const { totalEndedActivities, statsByMember } = await calculateParticipationBatch(members);

        const results = members.map((member) => {
            const statistics = statsByMember.get(String(member._id)) || {
                totalActivities: 0,
                attendedActivities: 0,
                participationRate: 0,
                eligible: false,
                totalPoints: 0
            };
            return {
                member: {
                    _id: member._id,
                    fullName: member.fullName,
                    email: member.email,
                    studentId: member.studentId,
                    department: member.department
                },
                ...statistics,
                certificate: certificateMap.get(String(member._id)) || null
            };
        });

        return res.status(200).json({
            success: true,
            totalActivities: totalEndedActivities,
            totalMembers: members.length,
            eligibleMembers: results.filter((item) => item.eligible).length,
            issuedCertificates: certificates.length,
            members: results
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Không thể tải danh sách chứng nhận.',
            error: error.message
        });
    }
};

export const getMyCertificate = async (req, res) => {
    try {
        const member = await User.findOne({
            _id: req.user.id,
            status: 'active'
        })
            .select('fullName email studentId clubPosition approvedAt createdAt department points')
            .populate('department', 'name code')
            .lean();

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản.' });
        }

        const { statsByMember } = await calculateParticipationBatch([member]);
        const statistics = statsByMember.get(String(member._id)) || {
            totalActivities: 0,
            attendedActivities: 0,
            participationRate: 0,
            eligible: false,
            totalPoints: 0
        };

        const certificate = await Certificate.findOne({ member: member._id })
            .populate('issuedBy', 'fullName')
            .lean();

        let verifyQrImage = '';
        if (certificate?.certificateCode) {
            verifyQrImage = await generateQrDataUrl(certificate.certificateCode, '#087f8c');
        }

        return res.status(200).json({
            success: true,
            member,
            ...statistics,
            certificate: certificate ? { ...certificate, verifyQrImage } : null
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Không thể lấy thông tin chứng nhận.',
            error: error.message
        });
    }
};

export const issueCertificate = async (req, res) => {
    try {
        const { memberId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(memberId)) {
            return res.status(400).json({ success: false, message: 'Mã thành viên không hợp lệ.' });
        }

        const member = await User.findOne({
            _id: memberId,
            role: { $in: ['member', 'board_leader'] },
            status: 'active'
        }).lean();

        if (!member) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy thành viên hợp lệ.' });
        }

        const { statsByMember } = await calculateParticipationBatch([member]);
        const statistics = statsByMember.get(String(member._id));

        if (!statistics?.eligible) {
            return res.status(400).json({
                success: false,
                message: 'Thành viên chưa đủ điều kiện cấp chứng nhận (tối thiểu 50% hoạt động).',
                ...statistics
            });
        }

        const existingCertificate = await Certificate.findOne({ member: member._id });
        if (existingCertificate) {
            return res.status(409).json({
                success: false,
                message: 'Thành viên đã được cấp chứng nhận.',
                certificate: existingCertificate
            });
        }

        const certificate = await Certificate.create({
            member: member._id,
            totalActivities: statistics.totalActivities,
            attendedActivities: statistics.attendedActivities,
            participationRate: statistics.participationRate,
            issuedBy: req.user.id
        });

        await notifyUsers([member._id], {
            title: 'Đã được cấp Giấy chứng nhận CLB',
            message: `Mã chứng nhận: ${certificate.certificateCode} (${statistics.participationRate}% tham gia).`,
            type: 'certificate',
            link: '/certificates'
        });

        await recordAudit({
            req,
            action: 'ISSUE_CERTIFICATE',
            targetType: 'Certificate',
            targetId: certificate._id,
            details: `Cấp chứng nhận ${certificate.certificateCode} cho ${member.fullName}`
        });

        return res.status(201).json({
            success: true,
            message: 'Cấp chứng nhận thành công.',
            certificate
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Thành viên đã được cấp chứng nhận.' });
        }
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const issueEligibleBatch = async (req, res) => {
    try {
        const members = await User.find({
            role: { $in: ['member', 'board_leader'] },
            status: 'active'
        })
            .select('_id fullName approvedAt createdAt')
            .lean();

        const existingCerts = await Certificate.find({
            member: { $in: members.map((m) => m._id) }
        }).select('member').lean();
        const issuedSet = new Set(existingCerts.map((c) => String(c.member)));

        const { statsByMember } = await calculateParticipationBatch(members);
        const toIssue = members.filter((m) => {
            if (issuedSet.has(String(m._id))) return false;
            return Boolean(statsByMember.get(String(m._id))?.eligible);
        });

        if (toIssue.length === 0) {
            return res.json({
                success: true,
                issuedCount: 0,
                message: 'Không có thành viên đủ điều kiện nào chưa được cấp chứng nhận.'
            });
        }

        const docs = await Promise.all(
            toIssue.map((m) => {
                const st = statsByMember.get(String(m._id));
                return Certificate.create({
                    member: m._id,
                    totalActivities: st.totalActivities,
                    attendedActivities: st.attendedActivities,
                    participationRate: st.participationRate,
                    issuedBy: req.user.id
                });
            })
        );

        await Promise.all(
            docs.map((cert) =>
                notifyUsers([cert.member], {
                    title: 'Đã được cấp Giấy chứng nhận CLB',
                    message: `Mã chứng nhận: ${cert.certificateCode} (${cert.participationRate}% tham gia).`,
                    type: 'certificate',
                    link: '/certificates'
                })
            )
        );

        await recordAudit({
            req,
            action: 'ISSUE_CERTIFICATE_BATCH',
            targetType: 'Certificate',
            details: `Cấp chứng nhận hàng loạt cho ${docs.length} thành viên đủ điều kiện`
        });

        return res.status(201).json({
            success: true,
            issuedCount: docs.length,
            message: `Đã cấp chứng nhận hàng loạt cho ${docs.length} thành viên.`
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const verifyCertificateCode = async (req, res) => {
    try {
        const code = String(req.params.code || '').trim();
        const cert = await Certificate.findOne({ certificateCode: code })
            .populate({
                path: 'member',
                select: 'fullName studentId faculty department',
                populate: { path: 'department', select: 'name code' }
            })
            .populate('issuedBy', 'fullName')
            .lean();

        if (!cert) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy chứng nhận với mã này.' });
        }

        return res.json({ success: true, valid: true, certificate: cert });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
