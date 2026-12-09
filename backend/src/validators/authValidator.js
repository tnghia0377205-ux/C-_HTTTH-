export const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());

export const validateRegisterInput = ({ fullName, email, password }) => {
    if (!fullName?.trim() || !email?.trim() || !password) {
        return 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.';
    }
    if (!isValidEmail(email)) {
        return 'Định dạng email không hợp lệ.';
    }
    if (String(password).length < 6) {
        return 'Mật khẩu phải có ít nhất 6 ký tự.';
    }
    return null;
};
