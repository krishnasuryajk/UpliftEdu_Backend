const express = require('express');
const router = express.Router();
const NotificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

// All routes require admin authentication
router.use(authMiddleware);
router.use(roleMiddleware('admin'));

router.post('/trigger/class-reminders', NotificationController.triggerClassReminders);
router.post('/trigger/mentor-reminders', NotificationController.triggerMentorReminders);
router.post('/trigger/progress-reports', NotificationController.triggerProgressReports);
router.post('/trigger/attendance-warnings', NotificationController.triggerAttendanceWarnings);

module.exports = router;