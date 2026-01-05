const express = require('express');
const router = express.Router();
const StudentController = require('../controllers/studentController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('student'));

router.get('/dashboard', StudentController.getDashboardOverview);
router.get('/today-classes', StudentController.getTodayClasses);
router.get('/courses', StudentController.getEnrolledCourses);
router.get('/courses/:batch_id/calendar', StudentController.getCourseCalendar);
router.post('/sessions/:session_id/submit-feedback', StudentController.submitFeedbackAndGetLink);
router.get('/sessions/:session_id/live-link', StudentController.getLiveClassLink);
router.get('/courses/:batch_id/attendance', StudentController.getAttendanceHistory);

module.exports = router;