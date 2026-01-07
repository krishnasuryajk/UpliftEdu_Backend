const express = require('express');
const router = express.Router();
const StudentController = require('../controllers/studentController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('student'));

/**
 * @swagger
 * /api/student/dashboard:
 *   get:
 *     summary: Get student dashboard overview
 *     description: Get student dashboard with statistics, upcoming classes, and course/chapter counts
 *     tags: [Student]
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
 *                     total_courses:
 *                       type: integer
 *                       example: 2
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
 *                     total_chapters:
 *                       type: integer
 *                       description: Total chapters across all enrolled courses
 *                       example: 18
 *       401:
 *         description: Unauthorized
 */
router.get('/dashboard', StudentController.getDashboardOverview);

/**
 * @swagger
 * /api/student/today-classes:
 *   get:
 *     summary: Get today's classes
 *     description: Get all class sessions scheduled for today that student is enrolled in
 *     tags: [Student]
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
 *                       has_submitted_feedback:
 *                         type: boolean
 *                       can_access_link:
 *                         type: boolean
 *       401:
 *         description: Unauthorized
 */
router.get('/today-classes', StudentController.getTodayClasses);

/**
 * @swagger
 * /api/student/courses:
 *   get:
 *     summary: Get enrolled courses with chapters
 *     description: Get all courses student is enrolled in, including chapters for each course
 *     tags: [Student]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Enrolled courses retrieved successfully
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
 *                       course_id:
 *                         type: integer
 *                       course_name:
 *                         type: string
 *                       course_code:
 *                         type: string
 *                       batch_id:
 *                         type: integer
 *                       batch_name:
 *                         type: string
 *                       chapters:
 *                         type: array
 *                         description: Chapters for this course
 *                         items:
 *                           $ref: '#/components/schemas/Chapter'
 *                       total_chapters:
 *                         type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/courses', StudentController.getEnrolledCourses);

/**
 * @swagger
 * /api/student/courses/{batch_id}/calendar:
 *   get:
 *     summary: Get course calendar
 *     description: Get calendar view of all class sessions for a specific batch. Student must be enrolled in the batch.
 *     tags: [Student]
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
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       session_id:
 *                         type: integer
 *                       session_date:
 *                         type: string
 *                         format: date
 *                       session_time:
 *                         type: string
 *                       topic:
 *                         type: string
 *                       session_status:
 *                         type: string
 *                         enum: [today, upcoming, past]
 *                       has_submitted_feedback:
 *                         type: boolean
 *                       live_link:
 *                         type: string
 *       403:
 *         description: Not enrolled in this batch
 *       401:
 *         description: Unauthorized
 */
router.get('/courses/:batch_id/calendar', StudentController.getCourseCalendar);

/**
 * @swagger
 * /api/student/sessions/{session_id}/submit-feedback:
 *   post:
 *     summary: Submit feedback and mark attendance
 *     description: Submit feedback for today's class session. Automatically marks attendance as present. New students (enrolled within 7 days) must provide joining process feedback.
 *     tags: [Student]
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
 *             properties:
 *               feedback_previous_class:
 *                 type: string
 *                 description: Feedback about previous class (required for regular students)
 *                 example: "Great session! Very informative."
 *               feedback_joining_process:
 *                 type: string
 *                 description: Feedback about joining process (required for new students enrolled within 7 days)
 *                 example: "Smooth onboarding process."
 *     responses:
 *       200:
 *         description: Feedback submitted and attendance marked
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
 *                   example: Feedback submitted and attendance marked
 *                 data:
 *                   type: object
 *                   properties:
 *                     attendance_id:
 *                       type: integer
 *                     session_id:
 *                       type: integer
 *                     live_link:
 *                       type: string
 *                       nullable: true
 *                     attendance_status:
 *                       type: string
 *                       example: present
 *       400:
 *         description: Validation error or session not for today
 *       403:
 *         description: Not enrolled in this batch
 *       401:
 *         description: Unauthorized
 */
router.post('/sessions/:session_id/submit-feedback', StudentController.submitFeedbackAndGetLink);

/**
 * @swagger
 * /api/student/sessions/{session_id}/live-link:
 *   get:
 *     summary: Get live class link
 *     description: Get live class link for today's session. Available only after submitting feedback and if mentor has posted the link.
 *     tags: [Student]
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
 *         description: Live link retrieved successfully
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
 *                     session_id:
 *                       type: integer
 *                     live_link:
 *                       type: string
 *                       example: "https://meet.google.com/abc-def-ghi"
 *                     can_access:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Session not for today or feedback not submitted
 *       403:
 *         description: Not enrolled in this batch
 *       404:
 *         description: Live link not yet posted by mentor
 *       401:
 *         description: Unauthorized
 */
router.get('/sessions/:session_id/live-link', StudentController.getLiveClassLink);

/**
 * @swagger
 * /api/student/courses/{batch_id}/attendance:
 *   get:
 *     summary: Get attendance history
 *     description: Get attendance history for a specific batch with statistics
 *     tags: [Student]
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
 *         description: Attendance history retrieved successfully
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
 *                     attendance:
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
 *                           status:
 *                             type: string
 *                             enum: [present, absent]
 *                           feedback_previous_class:
 *                             type: string
 *                             nullable: true
 *                           submitted_at:
 *                             type: string
 *                             format: date-time
 *                             nullable: true
 *                     statistics:
 *                       type: object
 *                       properties:
 *                         total_classes:
 *                           type: integer
 *                         present:
 *                           type: integer
 *                         absent:
 *                           type: integer
 *                         attendance_percentage:
 *                           type: string
 *       403:
 *         description: Not enrolled in this batch
 *       401:
 *         description: Unauthorized
 */
router.get('/courses/:batch_id/attendance', StudentController.getAttendanceHistory);

/**
 * @swagger
 * /api/student/notifications:
 *   get:
 *     summary: Get student notifications
 *     description: Get all notifications for the student. Includes notifications about new class sessions and live links.
 *     tags: [Student]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: include_read
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include read notifications
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum number of notifications to return
 *     responses:
 *       200:
 *         description: Notifications retrieved successfully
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
 *                     notifications:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           notification_id:
 *                             type: integer
 *                           title:
 *                             type: string
 *                           message:
 *                             type: string
 *                           type:
 *                             type: string
 *                             enum: [info, warning, success, error, session_created, live_link_posted]
 *                           entity_type:
 *                             type: string
 *                           entity_id:
 *                             type: integer
 *                           is_read:
 *                             type: boolean
 *                           created_at:
 *                             type: string
 *                             format: date-time
 *                     unread_count:
 *                       type: integer
 *                       example: 5
 *                     total:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/notifications', StudentController.getNotifications);

/**
 * @swagger
 * /api/student/notifications/{notification_id}/read:
 *   put:
 *     summary: Mark notification as read
 *     description: Mark a specific notification as read
 *     tags: [Student]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: notification_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Notification ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Notification marked as read
 *       404:
 *         description: Notification not found
 *       401:
 *         description: Unauthorized
 */
router.put('/notifications/:notification_id/read', StudentController.markNotificationAsRead);

/**
 * @swagger
 * /api/student/notifications/read-all:
 *   put:
 *     summary: Mark all notifications as read
 *     description: Mark all unread notifications as read for the student
 *     tags: [Student]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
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
 *                   example: Marked 5 notifications as read
 *                 data:
 *                   type: object
 *                   properties:
 *                     marked_count:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 */
router.put('/notifications/read-all', StudentController.markAllNotificationsAsRead);

module.exports = router;