export const formatDate = (value, includeTime = true) => {
    if (!value) return '--';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '--';
    return includeTime ? d.toLocaleString('vi-VN') : d.toLocaleDateString('vi-VN');
};
