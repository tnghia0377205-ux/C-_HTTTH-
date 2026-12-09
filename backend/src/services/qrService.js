import QRCode from 'qrcode';
import { randomUUID } from 'node:crypto';

export const ensureUserQrCode = async (user) => {
    if (!user.qrCode) {
        user.qrCode = randomUUID();
        await user.save();
    }
    return user.qrCode;
};

export const generateQrDataUrl = async (text, darkColor = '#173b35') => {
    return await QRCode.toDataURL(String(text), {
        errorCorrectionLevel: 'H',
        type: 'image/png',
        width: 320,
        margin: 2,
        color: {
            dark: darkColor,
            light: '#ffffff'
        }
    });
};
