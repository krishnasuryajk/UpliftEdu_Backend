const express = require('express');
const router = express.Router();
const ReportsController = require('../controllers/reportsController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);

router.get('/student-progress/:student_id', ReportsController.getStudentProgress);
router.get('/batch-attendance/:batch_id', roleMiddleware('admin', 'mentor'), ReportsController.generateBatchAttendanceReport);
router.get('/batch-attendance/:batch_id/export', roleMiddleware('admin', 'mentor'), ReportsController.exportAttendanceCSV);
router.get('/feedback/:batch_id', roleMiddleware('admin', 'mentor'), ReportsController.getFeedbackReport);
router.get('/system-stats', roleMiddleware('admin'), ReportsController.getSystemStatistics);
router.get('/monthly-trends', roleMiddleware('admin'), ReportsController.getMonthlyTrends);

module.exports = router;