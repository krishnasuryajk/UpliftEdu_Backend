const express = require('express');
const router = express.Router();
const SalesController = require('../controllers/salesController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');
const { validateId, validatePagination, validateEnrollmentStatus, validateStudentActivation } = require('../middleware/validation.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('sales'));

/**
 * @swagger
 * /api/sales/enrollments:
 *   get:
 *     summary: Get all enrollments (Sales)
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, contacted, in_process, payment_pending, confirmed, rejected]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: List of enrollments
 */
router.get('/enrollments', validatePagination, SalesController.getAllEnrollments);

/**
 * @swagger
 * /api/sales/enrollments/{id}:
 *   get:
 *     summary: Get enrollment by ID
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Enrollment details
 */
router.get('/enrollments/:id', validateId, SalesController.getEnrollmentById);

/**
 * @swagger
 * /api/sales/enrollments/{id}/status:
 *   put:
 *     summary: Update enrollment status
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - enrollment_status
 *             properties:
 *               enrollment_status:
 *                 type: string
 *                 enum: [pending, contacted, in_process, payment_pending, confirmed, rejected]
 *               notes:
 *                 type: string
 *                 maxLength: 1000
 *     responses:
 *       200:
 *         description: Status updated successfully
 */
router.put('/enrollments/:id/status', validateId, validateEnrollmentStatus, SalesController.updateEnrollmentStatus);

/**
 * @swagger
 * /api/sales/enrollments/{id}/activate:
 *   post:
 *     summary: Activate student account
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount_paid
 *             properties:
 *               amount_paid:
 *                 type: number
 *                 minimum: 0
 *               batch_id:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Student activated successfully
 */
router.post('/enrollments/:id/activate', validateId, validateStudentActivation, SalesController.activateStudent);

/**
 * @swagger
 * /api/sales/enrollments/{id}/assign:
 *   put:
 *     summary: Assign enrollment to self
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Enrollment assigned successfully
 */
router.put('/enrollments/:id/assign', validateId, SalesController.assignToSelf);

/**
 * @swagger
 * /api/sales/dashboard-stats:
 *   get:
 *     summary: Get sales dashboard statistics
 *     tags: [Sales]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics
 */
router.get('/dashboard-stats', SalesController.getDashboardStats);

module.exports = router;