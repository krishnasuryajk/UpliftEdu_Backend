const db = require('../config/database');

class StudentController {
  
  // Get student's enrolled courses
  static async getEnrolledCourses(req, res, next) {
    try {
      const studentId = req.user.profileId;

      const result = await db.query(
        `SELECT 
          e.enrollment_id,
          e.enrollment_date,
          e.confirmation_date,
          c.course_id,
          c.course_name,
          c.course_code,
          c.description as course_description,
          c.duration_weeks,
          c.price,
          b.batch_id,
          b.batch_name,
          b.start_date as batch_start_date,
          b.end_date as batch_end_date,
          b.max_students,
          (SELECT COUNT(*) FROM class_sessions WHERE batch_id = b.batch_id) as total_sessions,
          (SELECT COUNT(*) FROM student_attendance sa 
           JOIN class_sessions cs ON sa.session_id = cs.session_id 
           WHERE sa.student_id = e.student_id AND cs.batch_id = b.batch_id) as attended_sessions,
          (SELECT COUNT(*) FROM class_sessions 
           WHERE batch_id = b.batch_id AND session_date <= CURRENT_DATE) as sessions_so_far
        FROM enrollments e
        JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN batches b ON e.batch_id = b.batch_id
        WHERE e.student_id = $1 AND e.enrollment_status = 'confirmed'
        ORDER BY b.start_date DESC`,
        [studentId]
      );

      // Get chapters for each course
      const Chapter = require('../models/Chapter');
      const coursesWithChapters = await Promise.all(
        result.rows.map(async (enrollment) => {
          const chapters = await Chapter.findByCourse(enrollment.course_id, false);
          return {
            ...enrollment,
            chapters: chapters.map(ch => ({
              chapter_id: ch.chapter_id,
              chapter_number: ch.chapter_number,
              chapter_title: ch.chapter_title,
              description: ch.description,
              duration_hours: ch.duration_hours,
              order_sequence: ch.order_sequence
            })),
            total_chapters: chapters.length
          };
        })
      );

      res.json({
        success: true,
        data: coursesWithChapters
      });
    } catch (error) {
      next(error);
    }
  }

  // Get course calendar with all class sessions
  static async getCourseCalendar(req, res, next) {
    try {
      const studentId = req.user.profileId;
      const { batch_id } = req.params;

      // Verify student is enrolled in this batch
      const enrollmentCheck = await db.query(
        `SELECT e.enrollment_id 
         FROM enrollments e
         WHERE e.student_id = $1 AND e.batch_id = $2 AND e.enrollment_status = 'confirmed'`,
        [studentId, batch_id]
      );

      if (enrollmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this batch'
        });
      }

      // Get all class sessions with attendance status
      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          cs.is_completed,
          cs.live_link,
          sa.attendance_id,
          sa.feedback_previous_class,
          sa.feedback_joining_process,
          sa.submitted_at,
          CASE 
            WHEN sa.attendance_id IS NOT NULL THEN true
            ELSE false
          END as has_submitted_feedback,
          CASE 
            WHEN cs.session_date = CURRENT_DATE THEN 'today'
            WHEN cs.session_date > CURRENT_DATE THEN 'upcoming'
            WHEN cs.session_date < CURRENT_DATE THEN 'past'
          END as session_status
        FROM class_sessions cs
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = $1
        WHERE cs.batch_id = $2
        ORDER BY cs.session_date ASC`,
        [studentId, batch_id]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Submit feedback and get live class link (Attendance mechanism)
  static async submitFeedbackAndGetLink(req, res, next) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      const studentId = req.user.profileId;
      const { session_id } = req.params;
      const { feedback_previous_class, feedback_joining_process } = req.body;

      // Get session details
      const sessionResult = await client.query(
        `SELECT cs.*, b.batch_id
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         WHERE cs.session_id = $1`,
        [session_id]
      );

      if (sessionResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Class session not found'
        });
      }

      const session = sessionResult.rows[0];

      // Verify student is enrolled in this batch
      const enrollmentCheck = await client.query(
        `SELECT e.enrollment_id, e.confirmation_date
         FROM enrollments e
         WHERE e.student_id = $1 AND e.batch_id = $2 AND e.enrollment_status = 'confirmed'`,
        [studentId, session.batch_id]
      );

      if (enrollmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not enrolled in this batch'
        });
      }

      const enrollment = enrollmentCheck.rows[0];

      // Check if session is for today
      const sessionDate = new Date(session.session_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      sessionDate.setHours(0, 0, 0, 0);

      if (sessionDate.getTime() !== today.getTime()) {
        return res.status(400).json({
          success: false,
          message: 'You can only submit feedback and access live link for today\'s class'
        });
      }

      // Check if feedback already submitted
      const existingFeedback = await client.query(
        `SELECT attendance_id FROM student_attendance 
         WHERE student_id = $1 AND session_id = $2`,
        [studentId, session_id]
      );

      if (existingFeedback.rows.length > 0) {
        // Already submitted, just return the live link
        if (!session.live_link) {
          return res.status(400).json({
            success: false,
            message: 'Feedback already submitted. Live link not yet posted by mentor.'
          });
        }

        return res.json({
          success: true,
          message: 'You have already submitted feedback for this class',
          data: {
            live_link: session.live_link,
            session_date: session.session_date,
            topic: session.topic
          }
        });
      }

      // Determine if student is new (enrolled within 7 days)
      const enrollmentDate = new Date(enrollment.confirmation_date);
      const daysSinceEnrollment = Math.floor((today - enrollmentDate) / (1000 * 60 * 60 * 24));
      const isNewStudent = daysSinceEnrollment <= 7;

      // Validate feedback
      if (!feedback_previous_class && !isNewStudent) {
        return res.status(400).json({
          success: false,
          message: 'Please provide feedback about the previous class'
        });
      }

      if (isNewStudent && !feedback_joining_process) {
        return res.status(400).json({
          success: false,
          message: 'As a new student, please provide feedback about the joining process'
        });
      }

      // Insert attendance record (feedback submission = attendance)
      await client.query(
        `INSERT INTO student_attendance 
         (student_id, session_id, feedback_previous_class, feedback_joining_process)
         VALUES ($1, $2, $3, $4)`,
        [studentId, session_id, feedback_previous_class, feedback_joining_process]
      );

      await client.query('COMMIT');

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'SUBMIT_FEEDBACK',
          'class_session',
          session_id,
          JSON.stringify({ is_new_student: isNewStudent })
        ]
      );

      // Return live link if available
      if (!session.live_link) {
        return res.json({
          success: true,
          message: 'Feedback submitted successfully! Attendance marked. Live link will be available once mentor posts it.',
          data: {
            attendance_marked: true,
            live_link: null,
            session_date: session.session_date,
            topic: session.topic
          }
        });
      }

      res.json({
        success: true,
        message: 'Feedback submitted successfully! Attendance marked. Here is your live class link.',
        data: {
          attendance_marked: true,
          live_link: session.live_link,
          session_date: session.session_date,
          session_time: session.session_time,
          topic: session.topic,
          description: session.description
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get live class link (for students who already submitted feedback)
  static async getLiveClassLink(req, res, next) {
    try {
      const studentId = req.user.profileId;
      const { session_id } = req.params;

      // Check if student submitted feedback
      const attendanceCheck = await db.query(
        `SELECT sa.attendance_id 
         FROM student_attendance sa
         WHERE sa.student_id = $1 AND sa.session_id = $2`,
        [studentId, session_id]
      );

      if (attendanceCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Please submit feedback first to access the live class link'
        });
      }

      // Get session with live link
      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          cs.live_link
         FROM class_sessions cs
         WHERE cs.session_id = $1`,
        [session_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Class session not found'
        });
      }

      const session = result.rows[0];

      if (!session.live_link) {
        return res.json({
          success: false,
          message: 'Live link not yet posted by mentor. Please check back later.'
        });
      }

      res.json({
        success: true,
        data: session
      });
    } catch (error) {
      next(error);
    }
  }

  // Get student's attendance history
  static async getAttendanceHistory(req, res, next) {
    try {
      const studentId = req.user.profileId;
      const { batch_id } = req.params;

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          sa.feedback_previous_class,
          sa.feedback_joining_process,
          sa.submitted_at,
          CASE 
            WHEN sa.attendance_id IS NOT NULL THEN 'present'
            ELSE 'absent'
          END as status
        FROM class_sessions cs
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = $1
        WHERE cs.batch_id = $2 AND cs.session_date <= CURRENT_DATE
        ORDER BY cs.session_date DESC`,
        [studentId, batch_id]
      );

      // Calculate statistics
      const total = result.rows.length;
      const present = result.rows.filter(r => r.status === 'present').length;
      const absent = total - present;
      const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

      res.json({
        success: true,
        data: {
          attendance: result.rows,
          statistics: {
            total_classes: total,
            present,
            absent,
            attendance_percentage: percentage
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get today's classes across all enrolled batches
  static async getTodayClasses(req, res, next) {
    try {
      const studentId = req.user.profileId;

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          cs.live_link,
          c.course_name,
          b.batch_name,
          sa.attendance_id,
          CASE 
            WHEN sa.attendance_id IS NOT NULL THEN true
            ELSE false
          END as feedback_submitted
        FROM class_sessions cs
        JOIN batches b ON cs.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN enrollments e ON b.batch_id = e.batch_id
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = $1
        WHERE e.student_id = $1 
          AND e.enrollment_status = 'confirmed'
          AND cs.session_date = CURRENT_DATE
        ORDER BY cs.session_time ASC`,
        [studentId]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get student dashboard overview
  static async getDashboardOverview(req, res, next) {
    try {
      const studentId = req.user.profileId;

      // Get enrolled courses count
      const coursesResult = await db.query(
        `SELECT COUNT(DISTINCT c.course_id) as total_courses
         FROM enrollments e
         JOIN courses c ON e.course_id = c.course_id
         WHERE e.student_id = $1 AND e.enrollment_status = 'confirmed'`,
        [studentId]
      );

      // Get total chapters count across all enrolled courses
      const chaptersCountResult = await db.query(
        `SELECT COUNT(DISTINCT ch.chapter_id) as total_chapters
         FROM enrollments e
         JOIN courses c ON e.course_id = c.course_id
         JOIN course_chapters ch ON c.course_id = ch.course_id
         WHERE e.student_id = $1 
           AND e.enrollment_status = 'confirmed'
           AND ch.is_active = true`,
        [studentId]
      );

      // Get overall attendance
      const attendanceResult = await db.query(
        `SELECT 
          COUNT(DISTINCT cs.session_id) as total_classes,
          COUNT(DISTINCT sa.attendance_id) as attended_classes
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN enrollments e ON b.batch_id = e.batch_id
         LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = $1
         WHERE e.student_id = $1 
           AND e.enrollment_status = 'confirmed'
           AND cs.session_date <= CURRENT_DATE`,
        [studentId]
      );

      // Get today's classes
      const todayResult = await db.query(
        `SELECT COUNT(*) as classes_today
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN enrollments e ON b.batch_id = e.batch_id
         WHERE e.student_id = $1 
           AND e.enrollment_status = 'confirmed'
           AND cs.session_date = CURRENT_DATE`,
        [studentId]
      );

      // Get upcoming classes (next 7 days)
      const upcomingResult = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          c.course_name,
          b.batch_name
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         JOIN enrollments e ON b.batch_id = e.batch_id
         WHERE e.student_id = $1 
           AND e.enrollment_status = 'confirmed'
           AND cs.session_date > CURRENT_DATE
           AND cs.session_date <= CURRENT_DATE + INTERVAL '7 days'
         ORDER BY cs.session_date ASC, cs.session_time ASC
         LIMIT 5`,
        [studentId]
      );

      const attendance = attendanceResult.rows[0];
      const attendancePercentage = attendance.total_classes > 0 
        ? ((attendance.attended_classes / attendance.total_classes) * 100).toFixed(2)
        : 0;

      res.json({
        success: true,
        data: {
          total_courses: parseInt(coursesResult.rows[0].total_courses),
          total_classes: parseInt(attendance.total_classes),
          attended_classes: parseInt(attendance.attended_classes),
          attendance_percentage: parseFloat(attendancePercentage),
          classes_today: parseInt(todayResult.rows[0].classes_today),
          upcoming_classes: upcomingResult.rows,
          total_chapters: parseInt(chaptersCountResult.rows[0].total_chapters)
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get student notifications
  static async getNotifications(req, res, next) {
    try {
      const userId = req.user.userId;
      const { include_read = false, limit = 50 } = req.query;

      const Notification = require('../models/Notification');
      const notifications = await Notification.findByUserId(
        userId,
        include_read === 'true',
        parseInt(limit)
      );

      const unreadCount = await Notification.getUnreadCount(userId);

      res.json({
        success: true,
        data: {
          notifications,
          unread_count: unreadCount,
          total: notifications.length
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Mark notification as read
  static async markNotificationAsRead(req, res, next) {
    try {
      const userId = req.user.userId;
      const { notification_id } = req.params;

      const Notification = require('../models/Notification');
      const notification = await Notification.markAsRead(notification_id, userId);

      if (!notification) {
        return res.status(404).json({
          success: false,
          message: 'Notification not found'
        });
      }

      res.json({
        success: true,
        message: 'Notification marked as read',
        data: notification
      });
    } catch (error) {
      next(error);
    }
  }

  // Mark all notifications as read
  static async markAllNotificationsAsRead(req, res, next) {
    try {
      const userId = req.user.userId;

      const Notification = require('../models/Notification');
      const count = await Notification.markAllAsRead(userId);

      res.json({
        success: true,
        message: `Marked ${count} notifications as read`,
        data: {
          marked_count: count
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = StudentController;