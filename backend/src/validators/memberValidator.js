import { CLUB_POSITIONS } from '../constants/roles.js';
import { isValidEmail } from './authValidator.js';

export const validateMemberPayload = ({ fullName, email, role, clubPosition }, isCreate = true) => {
    if (isCreate && (!fullName?.trim() || !email?.trim())) {
        return 'Vui lòng nhập đầy đủ họ tên và email.';
    }
    if (email !== undefined && !isValidEmail(email)) {
        return 'Định dạng email không hợp lệ.';
    }
    if (role !== undefined && !['member', 'board_leader', 'admin'].includes(role)) {
        return 'Vai trò hệ thống không hợp lệ.';
    }
    if (clubPosition !== undefined && !CLUB_POSITIONS.includes(clubPosition)) {
        return 'Chức vụ trong CLB không hợp lệ.';
    }
    return null;
};
