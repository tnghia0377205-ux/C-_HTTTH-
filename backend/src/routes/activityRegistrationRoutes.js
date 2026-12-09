import express from 'express';
import {
    registerActivity,
    cancelActivityRegistration,
    getMyActivityRegistrations,
    getRegistrationsByActivity
} from '../controllers/activityRegistrationController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { adminOrLeader } from '../middlewares/roleMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/my', getMyActivityRegistrations);
router.get('/activity/:activityId', adminOrLeader, getRegistrationsByActivity);
router.post('/:activityId/register', registerActivity);
router.delete('/:activityId/register', cancelActivityRegistration);

export default router;
