const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');
const { validateCreateChapter, validateUpdateChapter, validateReorderChapters, validateId, validateCourseId } = require('../middleware/validation.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('admin'));

router.post('/sales/create', AdminController.createSalesAccount);
router.post('/mentor/create', AdminController.createMentorAccount);
router.get('/sales', AdminController.getAllSalesMembers);
router.get('/mentors', AdminController.getAllMentors);
router.post('/assign-mentor', AdminController.assignMentorToBatch);
/**
 * @swagger
 * /api/admin/courses:
 *   post:
 *     summary: Create a new course
 *     description: Admin only. Creates a new course with name, code, description, duration, and price.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - course_name
 *               - course_code
 *               - duration_weeks
 *               - price
 *             properties:
 *               course_name:
 *                 type: string
 *                 example: Full Stack Development
 *               course_code:
 *                 type: string
 *                 example: FSD001
 *               description:
 *                 type: string
 *                 example: Complete full stack development course
 *               duration_weeks:
 *                 type: integer
 *                 example: 12
 *               price:
 *                 type: number
 *                 example: 50000
 *     responses:
 *       201:
 *         description: Course created successfully
 *       400:
 *         description: Validation error
 */
router.post('/courses', AdminController.createCourse);

/**
 * @swagger
 * /api/admin/courses:
 *   get:
 *     summary: Get all courses
 *     description: Admin only. Retrieves all courses with batch and enrollment counts.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of all courses
 */
router.get('/courses', AdminController.getAllCourses);
router.post('/batches', AdminController.createBatch);
router.get('/batches', AdminController.getAllBatches);

/**
 * @swagger
 * /api/admin/batches/{batch_id}/students:
 *   get:
 *     summary: Get students in a batch
 *     description: Get list of all students enrolled in a specific batch with their details and attendance statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: batch_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Batch ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Students list retrieved successfully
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
 *                     batch:
 *                       type: object
 *                       properties:
 *                         batch_id:
 *                           type: integer
 *                         batch_name:
 *                           type: string
 *                         course_name:
 *                           type: string
 *                         max_students:
 *                           type: integer
 *                     students:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           student_id:
 *                             type: integer
 *                           full_name:
 *                             type: string
 *                           email:
 *                             type: string
 *                           phone:
 *                             type: string
 *                           enrollment_date:
 *                             type: string
 *                             format: date-time
 *                           confirmation_date:
 *                             type: string
 *                             format: date-time
 *                           amount_paid:
 *                             type: number
 *                           payment_status:
 *                             type: string
 *                           total_sessions:
 *                             type: integer
 *                           attended_sessions:
 *                             type: integer
 *                           attendance_percentage:
 *                             type: string
 *                     total_students:
 *                       type: integer
 *                     max_students:
 *                       type: integer
 *                     available_slots:
 *                       type: integer
 *       404:
 *         description: Batch not found
 *       401:
 *         description: Unauthorized
 */
router.get('/batches/:batch_id/students', validateId, AdminController.getBatchStudents);

// Chapter Management Routes

/**
 * @swagger
 * /api/admin/courses/{course_id}/chapters:
 *   post:
 *     summary: Create a new chapter for a course
 *     description: Admin only. Creates a new chapter with chapter number, title, description, and duration.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: course_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Course ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateChapterRequest'
 *     responses:
 *       201:
 *         description: Chapter created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Chapter created successfully
 *                 data:
 *                   $ref: '#/components/schemas/Chapter'
 *       400:
 *         description: Validation error or duplicate chapter number
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Course not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post('/courses/:course_id/chapters', validateCourseId, validateCreateChapter, AdminController.createChapter);

/**
 * @swagger
 * /api/admin/courses/{course_id}/chapters:
 *   get:
 *     summary: Get all chapters for a course
 *     description: Admin only. Retrieves all chapters for a specific course, ordered by sequence.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: course_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Course ID
 *         example: 1
 *       - in: query
 *         name: include_inactive
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include inactive chapters
 *     responses:
 *       200:
 *         description: Chapters retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ChapterListResponse'
 *       404:
 *         description: Course not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/courses/:course_id/chapters', validateCourseId, AdminController.getCourseChapters);

/**
 * @swagger
 * /api/admin/chapters/{chapter_id}:
 *   get:
 *     summary: Get a single chapter by ID
 *     description: Admin only. Retrieves detailed information about a specific chapter.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chapter_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Chapter ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Chapter retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Chapter'
 *       404:
 *         description: Chapter not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/chapters/:chapter_id', validateId, AdminController.getChapter);

/**
 * @swagger
 * /api/admin/chapters/{chapter_id}:
 *   put:
 *     summary: Update a chapter
 *     description: Admin only. Updates chapter information. All fields are optional.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chapter_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Chapter ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UpdateChapterRequest'
 *     responses:
 *       200:
 *         description: Chapter updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Chapter updated successfully
 *                 data:
 *                   $ref: '#/components/schemas/Chapter'
 *       400:
 *         description: Validation error or duplicate values
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Chapter not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/chapters/:chapter_id', validateId, validateUpdateChapter, AdminController.updateChapter);

/**
 * @swagger
 * /api/admin/chapters/{chapter_id}:
 *   delete:
 *     summary: Delete a chapter
 *     description: Admin only. Permanently deletes a chapter from the course.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: chapter_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Chapter ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Chapter deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Chapter deleted successfully
 *       404:
 *         description: Chapter not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/chapters/:chapter_id', validateId, AdminController.deleteChapter);

/**
 * @swagger
 * /api/admin/courses/{course_id}/chapters/reorder:
 *   put:
 *     summary: Reorder chapters for a course
 *     description: Admin only. Changes the display order of chapters without changing chapter numbers.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: course_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Course ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ReorderChaptersRequest'
 *           example:
 *             chapters:
 *               - chapter_id: 3
 *                 order_sequence: 1
 *               - chapter_id: 1
 *                 order_sequence: 2
 *               - chapter_id: 2
 *                 order_sequence: 3
 *     responses:
 *       200:
 *         description: Chapters reordered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: Chapters reordered successfully
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 *       404:
 *         description: Course not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/courses/:course_id/chapters/reorder', validateCourseId, validateReorderChapters, AdminController.reorderChapters);

module.exports = router;