import express from 'express';
import {
    getCertificateSummary,
    getMyCertificate,
    issueCertificate,
    issueEligibleBatch,
    verifyCertificateCode
} from '../controllers/certificateController.js';
import { protect, adminOnly } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Xac thuc ma chung nhan cong khai
router.get('/verify/:code', verifyCertificateCode);

router.use(protect);
router.get('/my', getMyCertificate);
router.get('/', adminOnly, getCertificateSummary);
router.post('/issue-batch', adminOnly, issueEligibleBatch);
router.post('/issue/:memberId', adminOnly, issueCertificate);

export default router;
