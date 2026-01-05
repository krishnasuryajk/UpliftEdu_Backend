const express = require('express');
const router = express.Router();
const MentorController = require('../controllers/mentorController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('mentor'));

router.get('/dashboard', MentorController.getDashboardOverview);
router.get('/today-classes', MentorController.getTodayClasses);
router.get('/batches', MentorController.getAssignedBatches);
router.get('/batches/:batch_id/calendar', MentorController.getBatchCalendar);
router.post('/sessions/:session_id/submit-feedback', MentorController.submitFeedbackAndPostLink);
router.get('/sessions/:session_id/attendance', MentorController.getSessionAttendance);
router.get('/batches/:batch_id/attendance-overview', MentorController.getBatchAttendanceOverview);
router.get('/batches/:batch_id/my-attendance', MentorController.getMentorAttendanceHistory);

module.exports = router;