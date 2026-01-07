const express = require('express');
const router = express.Router();
const MentorController = require('../controllers/mentorController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');
const { validateCreateSession } = require('../middleware/validation.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('mentor'));

/**
 * @swagger
 * /api/mentor/dashboard:
 *   get:
 *     summary: Get mentor dashboard overview
 *     description: Get mentor dashboard with statistics, upcoming classes, and courses with chapters
 *     tags: [Mentor]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard data retrieved successfully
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
 *                     total_batches:
 *                       type: integer
 *                       example: 3
 *                     total_students:
 *                       type: integer
 *                       example: 90
 *                     total_classes:
 *                       type: integer
 *                       example: 45
 *                     attended_classes:
 *                       type: integer
 *                       example: 40
 *                     attendance_percentage:
 *                       type: number
 *                       example: 88.89
 *                     classes_today:
 *                       type: integer
 *                       example: 2
 *                     upcoming_classes:
 *                       type: array
 *                       items:
 *                         type: object
 *                     total_courses:
 *                       type: integer
 *                       description: Total number of courses mentor is teaching
 *                       example: 3
 *                     total_chapters:
 *                       type: integer
 *                       description: Total number of chapters across all courses
 *                       example: 25
 *       401:
 *         description: Unauthorized
 */
router.get('/dashboard', MentorController.getDashboardOverview);

/**
 * @swagger
 * /api/mentor/today-classes:
 *   get:
 *     summary: Get today's classes
 *     description: Get all class sessions scheduled for today that mentor is assigned to
 *     tags: [Mentor]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Today's classes retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       session_id:
 *                         type: integer
 *                       batch_id:
 *                         type: integer
 *                       batch_name:
 *                         type: string
 *                       course_name:
 *                         type: string
 *                       session_date:
 *                         type: string
 *                         format: date
 *                       session_time:
 *                         type: string
 *                       topic:
 *                         type: string
 *                       description:
 *                         type: string
 *                       live_link:
 *                         type: string
 *                         nullable: true
 *                       feedback_submitted:
 *                         type: boolean
 *                       students_submitted_feedback:
 *                         type: integer
 *                       total_enrolled_students:
 *                         type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/today-classes', MentorController.getTodayClasses);

/**
 * @swagger
 * /api/mentor/batches:
 *   get:
 *     summary: Get assigned batches
 *     description: Get all batches assigned to the mentor with course and enrollment information
 *     tags: [Mentor]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Assigned batches retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       batch_id:
 *                         type: integer
 *                       batch_name:
 *                         type: string
 *                       course_id:
 *                         type: integer
 *                       course_name:
 *                         type: string
 *                       course_code:
 *                         type: string
 *                       start_date:
 *                         type: string
 *                         format: date
 *                       end_date:
 *                         type: string
 *                         format: date
 *                       max_students:
 *                         type: integer
 *                       enrolled_students:
 *                         type: integer
 *                       total_sessions:
 *                         type: integer
 *                       completed_sessions:
 *                         type: integer
 *                       upcoming_sessions:
 *                         type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/batches', MentorController.getAssignedBatches);

/**
 * @swagger
 * /api/mentor/batches/{batch_id}/students:
 *   get:
 *     summary: Get students in assigned batch
 *     description: Get list of all students enrolled in an assigned batch with their attendance statistics. Mentor must be assigned to the batch.
 *     tags: [Mentor]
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
 *                         course_code:
 *                           type: string
 *                         start_date:
 *                           type: string
 *                           format: date
 *                         end_date:
 *                           type: string
 *                           format: date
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
 *                           total_sessions:
 *                             type: integer
 *                           attended_sessions:
 *                             type: integer
 *                           attendance_percentage:
 *                             type: string
 *                     total_students:
 *                       type: integer
 *       403:
 *         description: Not assigned to this batch
 *       404:
 *         description: Batch not found
 *       401:
 *         description: Unauthorized
 */
router.get('/batches/:batch_id/students', MentorController.getBatchStudents);

/**
 * @swagger
 * /api/mentor/batches/{batch_id}/sessions:
 *   post:
 *     summary: Create class session
 *     description: Create a new class session for an assigned batch. Students will receive notifications. Can optionally include live link.
 *     tags: [Mentor]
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
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - session_date
 *               - session_time
 *               - topic
 *             properties:
 *               session_date:
 *                 type: string
 *                 format: date
 *                 example: "2024-01-20"
 *                 description: Session date (YYYY-MM-DD), cannot be in the past
 *               session_time:
 *                 type: string
 *                 pattern: '^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$'
 *                 example: "10:00:00"
 *                 description: Session time (HH:MM:SS)
 *               topic:
 *                 type: string
 *                 minLength: 3
 *                 maxLength: 255
 *                 example: "JavaScript Basics"
 *                 description: Session topic
 *               description:
 *                 type: string
 *                 maxLength: 1000
 *                 example: "Variables, functions, and control flow"
 *                 description: Optional session description
 *               live_link:
 *                 type: string
 *                 format: uri
 *                 example: "https://meet.google.com/abc-def-ghi"
 *                 description: Optional live class link (Google Meet, Zoom, etc.)
 *     responses:
 *       201:
 *         description: Session created successfully and students notified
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
 *                   example: Class session created successfully. Students have been notified.
 *                 data:
 *                   type: object
 *                   properties:
 *                     session:
 *                       type: object
 *                       properties:
 *                         session_id:
 *                           type: integer
 *                         batch_id:
 *                           type: integer
 *                         mentor_id:
 *                           type: integer
 *                         session_date:
 *                           type: string
 *                           format: date
 *                         session_time:
 *                           type: string
 *                         topic:
 *                           type: string
 *                         description:
 *                           type: string
 *                         live_link:
 *                           type: string
 *                           nullable: true
 *                     students_notified:
 *                       type: integer
 *                       example: 25
 *       400:
 *         description: Validation error or session date in past
 *       403:
 *         description: Not assigned to this batch
 *       401:
 *         description: Unauthorized
 */
router.post('/batches/:batch_id/sessions', validateCreateSession, MentorController.createSession);

/**
 * @swagger
 * /api/mentor/batches/{batch_id}/calendar:
 *   get:
 *     summary: Get batch calendar
 *     description: Get calendar view of all class sessions for a specific batch. Mentor must be assigned to the batch.
 *     tags: [Mentor]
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
 *         description: Calendar retrieved successfully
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
 *                     sessions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           session_id:
 *                             type: integer
 *                           session_date:
 *                             type: string
 *                             format: date
 *                           session_time:
 *                             type: string
 *                           topic:
 *                             type: string
 *                           session_status:
 *                             type: string
 *                             enum: [today, upcoming, past]
 *                           has_submitted_feedback:
 *                             type: boolean
 *                           students_attended:
 *                             type: integer
 *       403:
 *         description: Not assigned to this batch
 *       401:
 *         description: Unauthorized
 */
router.get('/batches/:batch_id/calendar', MentorController.getBatchCalendar);

/**
 * @swagger
 * /api/mentor/sessions/{session_id}/submit-feedback:
 *   post:
 *     summary: Submit feedback and post live link
 *     description: Submit session feedback and post live class link. Also marks mentor attendance for the session.
 *     tags: [Mentor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: session_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Session ID
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - live_link
 *             properties:
 *               live_link:
 *                 type: string
 *                 format: uri
 *                 description: Live class link (Google Meet, Zoom, etc.)
 *                 example: "https://meet.google.com/abc-def-ghi"
 *               feedback:
 *                 type: string
 *                 description: Optional session feedback
 *                 example: "Great session! Students were engaged."
 *     responses:
 *       200:
 *         description: Feedback submitted and live link posted successfully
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
 *                   example: Feedback submitted and live link posted successfully! Mentor attendance marked.
 *                 data:
 *                   type: object
 *                   properties:
 *                     session_id:
 *                       type: integer
 *                     live_link:
 *                       type: string
 *                     mentor_attendance_marked:
 *                       type: boolean
 *                     students_ready:
 *                       type: integer
 *       400:
 *         description: Validation error
 *       403:
 *         description: Not assigned to this batch
 *       404:
 *         description: Session not found
 *       401:
 *         description: Unauthorized
 */
router.post('/sessions/:session_id/submit-feedback', MentorController.submitFeedbackAndPostLink);

/**
 * @swagger
 * /api/mentor/sessions/{session_id}/attendance:
 *   get:
 *     summary: Get session attendance
 *     description: Get attendance list for a specific class session with student details
 *     tags: [Mentor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: session_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Session ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Attendance retrieved successfully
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
 *                     session:
 *                       type: object
 *                       properties:
 *                         session_id:
 *                           type: integer
 *                         session_date:
 *                           type: string
 *                           format: date
 *                         topic:
 *                           type: string
 *                         total_students:
 *                           type: integer
 *                     attendance:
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
 *                           attendance_status:
 *                             type: string
 *                             enum: [present, absent]
 *                           feedback_submitted:
 *                             type: boolean
 *                           submitted_at:
 *                             type: string
 *                             format: date-time
 *                     statistics:
 *                       type: object
 *                       properties:
 *                         present:
 *                           type: integer
 *                         absent:
 *                           type: integer
 *                         attendance_percentage:
 *                           type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Session not found
 */
router.get('/sessions/:session_id/attendance', MentorController.getSessionAttendance);

/**
 * @swagger
 * /api/mentor/batches/{batch_id}/attendance-overview:
 *   get:
 *     summary: Get batch attendance overview
 *     description: Get overall attendance statistics for a batch with individual student attendance
 *     tags: [Mentor]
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
 *         description: Attendance overview retrieved successfully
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
 *                     attendance_summary:
 *                       type: object
 *                       properties:
 *                         total_sessions:
 *                           type: integer
 *                         average_attendance:
 *                           type: string
 *                         students_attendance:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               student_id:
 *                                 type: integer
 *                               full_name:
 *                                 type: string
 *                               present:
 *                                 type: integer
 *                               absent:
 *                                 type: integer
 *                               attendance_percentage:
 *                                 type: string
 *       403:
 *         description: Not assigned to this batch
 *       401:
 *         description: Unauthorized
 */
router.get('/batches/:batch_id/attendance-overview', MentorController.getBatchAttendanceOverview);

/**
 * @swagger
 * /api/mentor/batches/{batch_id}/my-attendance:
 *   get:
 *     summary: Get mentor attendance history
 *     description: Get mentor's own attendance/participation history for a batch
 *     tags: [Mentor]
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
 *         description: Mentor attendance history retrieved successfully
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
 *                     sessions_conducted:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           session_id:
 *                             type: integer
 *                           session_date:
 *                             type: string
 *                             format: date
 *                           topic:
 *                             type: string
 *                           is_completed:
 *                             type: boolean
 *                           attendance_count:
 *                             type: integer
 *                     total_sessions_conducted:
 *                       type: integer
 *                     total_sessions_scheduled:
 *                       type: integer
 *       403:
 *         description: Not assigned to this batch
 *       401:
 *         description: Unauthorized
 */
router.get('/batches/:batch_id/my-attendance', MentorController.getMentorAttendanceHistory);

module.exports = router;