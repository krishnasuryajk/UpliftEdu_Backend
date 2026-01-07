const express = require('express');
const router = express.Router();
const PublicController = require('../controllers/publicController');
const { validateEnrollment, validateCourseId, validatePagination } = require('../middleware/validation.middleware');

/**
 * @swagger
 * /api/public/courses:
 *   get:
 *     summary: Get all active courses
 *     tags: [Public]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of active courses
 */
router.get('/courses', validatePagination, PublicController.getActiveCourses);

/**
 * @swagger
 * /api/public/courses/{course_id}:
 *   get:
 *     summary: Get course details with chapters
 *     description: Retrieves course information including active chapters and upcoming batches
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: course_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Course ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Course details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     course:
 *                       type: object
 *                       properties:
 *                         course_id:
 *                           type: integer
 *                           example: 1
 *                         course_name:
 *                           type: string
 *                           example: Full Stack Development
 *                         course_code:
 *                           type: string
 *                           example: FSD001
 *                         description:
 *                           type: string
 *                         duration_weeks:
 *                           type: integer
 *                           example: 12
 *                         price:
 *                           type: number
 *                           example: 50000
 *                     chapters:
 *                       type: array
 *                       description: Active chapters for the course
 *                       items:
 *                         $ref: '#/components/schemas/Chapter'
 *                     upcoming_batches:
 *                       type: array
 *                       description: Upcoming batches for the course
 *                       items:
 *                         type: object
 *                         properties:
 *                           batch_id:
 *                             type: integer
 *                           batch_name:
 *                             type: string
 *                           start_date:
 *                             type: string
 *                             format: date
 *                           end_date:
 *                             type: string
 *                             format: date
 *                           max_students:
 *                             type: integer
 *                           enrolled_students:
 *                             type: integer
 *       404:
 *         description: Course not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/courses/:course_id', validateCourseId, PublicController.getCourseDetails);

/**
 * @swagger
 * /api/public/enroll:
 *   post:
 *     summary: Submit enrollment request
 *     tags: [Public]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - full_name
 *               - email
 *               - phone
 *               - course_id
 *             properties:
 *               full_name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *                 pattern: '^[0-9]{10}$'
 *               course_id:
 *                 type: integer
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *               address:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       201:
 *         description: Enrollment submitted successfully
 *       400:
 *         description: Validation error
 */
router.post('/enroll', validateEnrollment, PublicController.submitEnrollment);

module.exports = router;