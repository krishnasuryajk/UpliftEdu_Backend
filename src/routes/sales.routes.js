const express = require('express');
const router = express.Router();
const SalesController = require('../controllers/salesController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('sales'));

router.get('/enrollments', SalesController.getAllEnrollments);
router.get('/enrollments/:id', SalesController.getEnrollmentById);
router.put('/enrollments/:id/status', SalesController.updateEnrollmentStatus);
router.post('/enrollments/:id/activate', SalesController.activateStudent);
router.put('/enrollments/:id/assign', SalesController.assignToSelf);
router.get('/dashboard-stats', SalesController.getDashboardStats);

module.exports = router;