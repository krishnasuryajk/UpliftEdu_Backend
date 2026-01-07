const db = require('../config/database');

class MentorController {
  
  // Get mentor's assigned batches
  static async getAssignedBatches(req, res, next) {
    try {
      const mentorId = req.user.profileId;

      const result = await db.query(
        `SELECT 
          b.batch_id,
          b.batch_name,
          b.start_date,
          b.end_date,
          b.max_students,
          c.course_id,
          c.course_name,
          c.course_code,
          c.duration_weeks,
          mba.assigned_at,
          COUNT(DISTINCT e.enrollment_id) as enrolled_students,
          COUNT(DISTINCT cs.session_id) as total_sessions,
          COUNT(DISTINCT CASE WHEN cs.session_date <= CURRENT_DATE THEN cs.session_id END) as completed_sessions
        FROM mentor_batch_assignments mba
        JOIN batches b ON mba.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
        LEFT JOIN class_sessions cs ON b.batch_id = cs.batch_id
        WHERE mba.mentor_id = $1 AND b.is_active = true
        GROUP BY b.batch_id, b.batch_name, b.start_date, b.end_date, b.max_students,
                 c.course_id, c.course_name, c.course_code, c.duration_weeks, mba.assigned_at
        ORDER BY b.start_date DESC`,
        [mentorId]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get batch calendar (all class sessions)
  static async getBatchCalendar(req, res, next) {
    try {
      const mentorId = req.user.profileId;
      const { batch_id } = req.params;

      // Verify mentor is assigned to this batch
      const assignmentCheck = await db.query(
        `SELECT assignment_id FROM mentor_batch_assignments
         WHERE mentor_id = $1 AND batch_id = $2`,
        [mentorId, batch_id]
      );

      if (assignmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this batch'
        });
      }

      // Get all sessions with mentor attendance status
      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          cs.live_link,
          cs.is_completed,
          ma.mentor_attendance_id,
          ma.feedback_previous_class as mentor_feedback,
          ma.posted_at,
          CASE 
            WHEN ma.mentor_attendance_id IS NOT NULL THEN true
            ELSE false
          END as has_submitted_feedback,
          CASE 
            WHEN cs.session_date = CURRENT_DATE THEN 'today'
            WHEN cs.session_date > CURRENT_DATE THEN 'upcoming'
            WHEN cs.session_date < CURRENT_DATE THEN 'past'
          END as session_status,
          COUNT(DISTINCT sa.attendance_id) as students_attended,
          COUNT(DISTINCT e.enrollment_id) as total_enrolled_students
        FROM class_sessions cs
        LEFT JOIN mentor_attendance ma ON cs.session_id = ma.session_id AND ma.mentor_id = $1
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id
        LEFT JOIN enrollments e ON cs.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
        WHERE cs.batch_id = $2
        GROUP BY cs.session_id, cs.session_date, cs.session_time, cs.topic, cs.description,
                 cs.live_link, cs.is_completed, ma.mentor_attendance_id, ma.feedback_previous_class, ma.posted_at
        ORDER BY cs.session_date ASC`,
        [mentorId, batch_id]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Submit feedback and post live link (Mentor attendance mechanism)
  static async submitFeedbackAndPostLink(req, res, next) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      const mentorId = req.user.profileId;
      const { session_id } = req.params;
      const { feedback_previous_class, live_link } = req.body;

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

      // Verify mentor is assigned to this batch
      const assignmentCheck = await client.query(
        `SELECT assignment_id FROM mentor_batch_assignments
         WHERE mentor_id = $1 AND batch_id = $2`,
        [mentorId, session.batch_id]
      );

      if (assignmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this batch'
        });
      }

      // Check if session is for today
      const sessionDate = new Date(session.session_date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      sessionDate.setHours(0, 0, 0, 0);

      if (sessionDate.getTime() !== today.getTime()) {
        return res.status(400).json({
          success: false,
          message: 'You can only submit feedback and post live link for today\'s class'
        });
      }

      // Check if feedback already submitted
      const existingFeedback = await client.query(
        `SELECT mentor_attendance_id FROM mentor_attendance
         WHERE mentor_id = $1 AND session_id = $2`,
        [mentorId, session_id]
      );

      if (existingFeedback.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'You have already submitted feedback for this class'
        });
      }

      // Validate feedback
      if (!feedback_previous_class) {
        return res.status(400).json({
          success: false,
          message: 'Please provide feedback about the previous class'
        });
      }

      // Validate live link
      if (!live_link) {
        return res.status(400).json({
          success: false,
          message: 'Please provide the live class link'
        });
      }

      // Insert mentor attendance record (feedback submission = attendance)
      await client.query(
        `INSERT INTO mentor_attendance 
         (mentor_id, session_id, feedback_previous_class)
         VALUES ($1, $2, $3)`,
        [mentorId, session_id, feedback_previous_class]
      );

      // Update session with live link
      await client.query(
        `UPDATE class_sessions 
         SET live_link = $1, updated_at = CURRENT_TIMESTAMP
         WHERE session_id = $2`,
        [live_link, session_id]
      );

      await client.query('COMMIT');

      // Create notifications for all enrolled students about live link
      // ONLY students enrolled in THIS SPECIFIC BATCH will receive notifications
      const Notification = require('../models/Notification');
      const logger = require('../config/logger');
      
      const studentsResult = await db.query(
        `SELECT 
          u.user_id,
          s.student_id,
          s.full_name,
          c.course_name,
          b.batch_name,
          b.batch_id
         FROM enrollments e
         JOIN students s ON e.student_id = s.student_id
         JOIN users u ON s.user_id = u.user_id
         JOIN batches b ON e.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         WHERE e.batch_id = (SELECT batch_id FROM class_sessions WHERE session_id = $1)
           AND e.enrollment_status = 'confirmed' 
           AND u.is_active = true
           AND b.is_active = true`,
        [session_id]
      );

      // Create notifications ONLY for students enrolled in this specific batch
      if (studentsResult.rows.length > 0) {
        const notifications = studentsResult.rows.map(student => ({
          user_id: student.user_id,
          title: 'Live Class Link Posted',
          message: `Live link for class "${session.topic}" on ${session.session_date} at ${session.session_time} is now available: ${live_link}`,
          type: 'live_link_posted',
          entity_type: 'class_session',
          entity_id: session_id
        }));

        await Notification.createBulk(notifications);
        logger.info('Live link notifications created', {
          session_id,
          batch_id: studentsResult.rows[0].batch_id,
          students_notified: notifications.length,
          student_ids: studentsResult.rows.map(s => s.student_id)
        });
      } else {
        logger.warn('No students to notify for live link', {
          session_id
        });
      }

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'POST_LIVE_LINK',
          'class_session',
          session_id,
          JSON.stringify({ live_link, has_feedback: true })
        ]
      );

      // Get count of students who submitted feedback
      const studentCountResult = await db.query(
        `SELECT COUNT(*) as students_ready
         FROM student_attendance
         WHERE session_id = $1`,
        [session_id]
      );

      res.json({
        success: true,
        message: 'Feedback submitted and live link posted successfully! Students have been notified. Mentor attendance marked.',
        data: {
          session_id,
          live_link,
          session_date: session.session_date,
          session_time: session.session_time,
          topic: session.topic,
          mentor_attendance_marked: true,
          students_ready: parseInt(studentCountResult.rows[0].students_ready),
          students_notified: studentsResult.rows.length
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get today's classes for mentor
  static async getTodayClasses(req, res, next) {
    try {
      const mentorId = req.user.profileId;

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          cs.live_link,
          b.batch_id,
          b.batch_name,
          c.course_name,
          ma.mentor_attendance_id,
          CASE 
            WHEN ma.mentor_attendance_id IS NOT NULL THEN true
            ELSE false
          END as feedback_submitted,
          COUNT(DISTINCT sa.attendance_id) as students_submitted_feedback,
          COUNT(DISTINCT e.enrollment_id) as total_enrolled_students
        FROM class_sessions cs
        JOIN batches b ON cs.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
        LEFT JOIN mentor_attendance ma ON cs.session_id = ma.session_id AND ma.mentor_id = $1
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id
        LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
        WHERE mba.mentor_id = $1 AND cs.session_date = CURRENT_DATE
        GROUP BY cs.session_id, cs.session_date, cs.session_time, cs.topic, cs.description,
                 cs.live_link, b.batch_id, b.batch_name, c.course_name, ma.mentor_attendance_id
        ORDER BY cs.session_time ASC`,
        [mentorId]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get student attendance for a specific session
  static async getSessionAttendance(req, res, next) {
    try {
      const mentorId = req.user.profileId;
      const { session_id } = req.params;

      // Verify mentor has access to this session
      const accessCheck = await db.query(
        `SELECT cs.session_id
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
         WHERE cs.session_id = $1 AND mba.mentor_id = $2`,
        [session_id, mentorId]
      );

      if (accessCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to this session'
        });
      }

      // Get all students and their attendance
      const result = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          sa.attendance_id,
          sa.feedback_previous_class,
          sa.feedback_joining_process,
          sa.submitted_at,
          CASE 
            WHEN sa.attendance_id IS NOT NULL THEN 'present'
            ELSE 'absent'
          END as status
        FROM enrollments e
        JOIN students s ON e.student_id = s.student_id
        JOIN users u ON s.user_id = u.user_id
        LEFT JOIN student_attendance sa ON s.student_id = sa.student_id AND sa.session_id = $1
        WHERE e.batch_id = (SELECT batch_id FROM class_sessions WHERE session_id = $1)
          AND e.enrollment_status = 'confirmed'
        ORDER BY s.full_name ASC`,
        [session_id]
      );

      // Calculate statistics
      const total = result.rows.length;
      const present = result.rows.filter(r => r.status === 'present').length;
      const absent = total - present;
      const percentage = total > 0 ? ((present / total) * 100).toFixed(2) : 0;

      res.json({
        success: true,
        data: {
          students: result.rows,
          statistics: {
            total_students: total,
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

  // Get batch attendance overview (all sessions)
  static async getBatchAttendanceOverview(req, res, next) {
    try {
      const mentorId = req.user.profileId;
      const { batch_id } = req.params;

      // Verify mentor access
      const assignmentCheck = await db.query(
        `SELECT assignment_id FROM mentor_batch_assignments
         WHERE mentor_id = $1 AND batch_id = $2`,
        [mentorId, batch_id]
      );

      if (assignmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this batch'
        });
      }

      // Get attendance data for each student
      const result = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          COUNT(DISTINCT cs.session_id) as total_classes,
          COUNT(DISTINCT sa.attendance_id) as attended_classes,
          ROUND(
            CASE 
              WHEN COUNT(DISTINCT cs.session_id) > 0 
              THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
              ELSE 0 
            END, 2
          ) as attendance_percentage
        FROM enrollments e
        JOIN students s ON e.student_id = s.student_id
        JOIN users u ON s.user_id = u.user_id
        CROSS JOIN class_sessions cs
        LEFT JOIN student_attendance sa ON s.student_id = sa.student_id AND cs.session_id = sa.session_id
        WHERE e.batch_id = $1 
          AND e.enrollment_status = 'confirmed'
          AND cs.batch_id = $1
          AND cs.session_date <= CURRENT_DATE
        GROUP BY s.student_id, s.full_name, u.email
        ORDER BY attendance_percentage DESC, s.full_name ASC`,
        [batch_id]
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get mentor's attendance history
  static async getMentorAttendanceHistory(req, res, next) {
    try {
      const mentorId = req.user.profileId;
      const { batch_id } = req.params;

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.live_link,
          ma.feedback_previous_class,
          ma.posted_at,
          CASE 
            WHEN ma.mentor_attendance_id IS NOT NULL THEN 'present'
            ELSE 'absent'
          END as status,
          COUNT(DISTINCT sa.attendance_id) as students_attended
        FROM class_sessions cs
        LEFT JOIN mentor_attendance ma ON cs.session_id = ma.session_id AND ma.mentor_id = $1
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id
        WHERE cs.batch_id = $2 AND cs.session_date <= CURRENT_DATE
        GROUP BY cs.session_id, cs.session_date, cs.session_time, cs.topic, cs.live_link,
                 ma.feedback_previous_class, ma.posted_at, ma.mentor_attendance_id
        ORDER BY cs.session_date DESC`,
        [mentorId, batch_id]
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

  // Get mentor dashboard overview
  static async getDashboardOverview(req, res, next) {
    try {
      const mentorId = req.user.profileId;

      // Get total assigned batches
      const batchesResult = await db.query(
        `SELECT COUNT(DISTINCT batch_id) as total_batches
         FROM mentor_batch_assignments
         WHERE mentor_id = $1`,
        [mentorId]
      );

      // Get total students across all batches
      const studentsResult = await db.query(
        `SELECT COUNT(DISTINCT e.student_id) as total_students
         FROM mentor_batch_assignments mba
         JOIN enrollments e ON mba.batch_id = e.batch_id
         WHERE mba.mentor_id = $1 AND e.enrollment_status = 'confirmed'`,
        [mentorId]
      );

      // Get mentor's attendance
      const attendanceResult = await db.query(
        `SELECT 
          COUNT(DISTINCT cs.session_id) as total_classes,
          COUNT(DISTINCT ma.mentor_attendance_id) as attended_classes
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
         LEFT JOIN mentor_attendance ma ON cs.session_id = ma.session_id AND ma.mentor_id = $1
         WHERE mba.mentor_id = $1 AND cs.session_date <= CURRENT_DATE`,
        [mentorId]
      );

      // Get today's classes count
      const todayResult = await db.query(
        `SELECT COUNT(*) as classes_today
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
         WHERE mba.mentor_id = $1 AND cs.session_date = CURRENT_DATE`,
        [mentorId]
      );

      // Get upcoming classes (next 7 days)
      const upcomingResult = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          b.batch_name,
          c.course_name
         FROM class_sessions cs
         JOIN batches b ON cs.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
         WHERE mba.mentor_id = $1 
           AND cs.session_date > CURRENT_DATE
           AND cs.session_date <= CURRENT_DATE + INTERVAL '7 days'
         ORDER BY cs.session_date ASC, cs.session_time ASC
         LIMIT 5`,
        [mentorId]
      );

      // Get total courses count that mentor is teaching
      const coursesCountResult = await db.query(
        `SELECT COUNT(DISTINCT c.course_id) as total_courses
         FROM mentor_batch_assignments mba
         JOIN batches b ON mba.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         WHERE mba.mentor_id = $1 AND c.is_active = true`,
        [mentorId]
      );

      // Get total chapters count across all courses mentor is teaching
      const chaptersCountResult = await db.query(
        `SELECT COUNT(DISTINCT ch.chapter_id) as total_chapters
         FROM mentor_batch_assignments mba
         JOIN batches b ON mba.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         JOIN course_chapters ch ON c.course_id = ch.course_id
         WHERE mba.mentor_id = $1 AND c.is_active = true AND ch.is_active = true`,
        [mentorId]
      );

      const attendance = attendanceResult.rows[0];
      const attendancePercentage = attendance.total_classes > 0
        ? ((attendance.attended_classes / attendance.total_classes) * 100).toFixed(2)
        : 0;

      res.json({
        success: true,
        data: {
          total_batches: parseInt(batchesResult.rows[0].total_batches),
          total_students: parseInt(studentsResult.rows[0].total_students),
          total_classes: parseInt(attendance.total_classes),
          attended_classes: parseInt(attendance.attended_classes),
          attendance_percentage: parseFloat(attendancePercentage),
          classes_today: parseInt(todayResult.rows[0].classes_today),
          upcoming_classes: upcomingResult.rows,
          total_courses: parseInt(coursesCountResult.rows[0].total_courses),
          total_chapters: parseInt(chaptersCountResult.rows[0].total_chapters)
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Create class session for assigned batch
  static async createSession(req, res, next) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      const mentorId = req.user.profileId;
      const { batch_id } = req.params;
      const { session_date, session_time, topic, description, live_link } = req.body;

      // Verify mentor is assigned to this batch
      const assignmentCheck = await client.query(
        `SELECT assignment_id FROM mentor_batch_assignments
         WHERE mentor_id = $1 AND batch_id = $2`,
        [mentorId, batch_id]
      );

      if (assignmentCheck.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this batch'
        });
      }

      // Create class session
      const ClassSession = require('../models/ClassSession');
      const session = await ClassSession.create(
        batch_id,
        mentorId,
        session_date,
        session_time,
        topic,
        description
      );

      // If live_link is provided, update session with live link
      if (live_link) {
        await ClassSession.postLiveLink(session.session_id, live_link);
        session.live_link = live_link;
      }

      // Get all enrolled students for THIS SPECIFIC BATCH ONLY
      // Only students enrolled in this batch_id will receive notifications
      const studentsResult = await client.query(
        `SELECT 
          s.student_id,
          u.user_id,
          s.full_name,
          u.email,
          c.course_name,
          b.batch_name,
          b.batch_id
         FROM enrollments e
         JOIN students s ON e.student_id = s.student_id
         JOIN users u ON s.user_id = u.user_id
         JOIN batches b ON e.batch_id = b.batch_id
         JOIN courses c ON b.course_id = c.course_id
         WHERE e.batch_id = $1 
           AND e.enrollment_status = 'confirmed' 
           AND u.is_active = true
           AND b.is_active = true`,
        [batch_id]
      );

      // Verify batch exists and is active
      if (studentsResult.rows.length === 0) {
        // Check if batch exists at all
        const batchCheck = await client.query(
          `SELECT batch_id, batch_name, is_active FROM batches WHERE batch_id = $1`,
          [batch_id]
        );
        
        if (batchCheck.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(404).json({
            success: false,
            message: 'Batch not found'
          });
        }
        
        if (!batchCheck.rows[0].is_active) {
          await client.query('ROLLBACK');
          return res.status(400).json({
            success: false,
            message: 'Batch is not active'
          });
        }
      }

      // Create notifications ONLY for students enrolled in this specific batch
      const Notification = require('../models/Notification');
      const logger = require('../config/logger');
      
      const notifications = studentsResult.rows.map(student => ({
        user_id: student.user_id,
        title: live_link ? 'New Class Session with Live Link' : 'New Class Session Scheduled',
        message: live_link
          ? `A new class "${topic}" has been scheduled for ${session_date} at ${session_time}. Live link: ${live_link}`
          : `A new class "${topic}" has been scheduled for ${session_date} at ${session_time} for ${student.course_name} - ${student.batch_name}.`,
        type: 'session_created',
        entity_type: 'class_session',
        entity_id: session.session_id
      }));

      if (notifications.length > 0) {
        await Notification.createBulk(notifications);
        logger.info('Session notifications created', {
          batch_id,
          session_id: session.session_id,
          students_notified: notifications.length,
          student_ids: studentsResult.rows.map(s => s.student_id)
        });
      } else {
        logger.warn('No students to notify for session', {
          batch_id,
          session_id: session.session_id
        });
      }

      await client.query('COMMIT');

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'CREATE_SESSION',
          'class_session',
          session.session_id,
          JSON.stringify({ batch_id, topic, session_date, has_live_link: !!live_link })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Class session created successfully. Students have been notified.',
        data: {
          session: {
            ...session,
            live_link: session.live_link || null
          },
          students_notified: studentsResult.rows.length
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get students in assigned batch
  static async getBatchStudents(req, res, next) {
    try {
      const mentorId = req.user.profileId;
      const { batch_id } = req.params;

      // Verify mentor is assigned to this batch
      const assignmentCheck = await db.query(
        `SELECT assignment_id FROM mentor_batch_assignments
         WHERE mentor_id = $1 AND batch_id = $2`,
        [mentorId, batch_id]
      );

      if (assignmentCheck.rows.length === 0) {
        return res.status(403).json({
          success: false,
          message: 'You are not assigned to this batch'
        });
      }

      // Get batch details
      const batchResult = await db.query(
        `SELECT b.*, c.course_name, c.course_code
         FROM batches b
         JOIN courses c ON b.course_id = c.course_id
         WHERE b.batch_id = $1`,
        [batch_id]
      );

      if (batchResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found'
        });
      }

      // Get all students enrolled in this batch
      const studentsResult = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          s.phone,
          e.enrollment_id,
          e.enrollment_date,
          e.confirmation_date,
          COUNT(DISTINCT cs.session_id) as total_sessions,
          COUNT(DISTINCT sa.attendance_id) as attended_sessions,
          ROUND(
            CASE 
              WHEN COUNT(DISTINCT cs.session_id) > 0 
              THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
              ELSE 0 
            END, 2
          ) as attendance_percentage
         FROM enrollments e
         JOIN students s ON e.student_id = s.student_id
         JOIN users u ON s.user_id = u.user_id
         LEFT JOIN class_sessions cs ON e.batch_id = cs.batch_id
         LEFT JOIN student_attendance sa ON s.student_id = sa.student_id AND cs.session_id = sa.session_id
         WHERE e.batch_id = $1 
           AND e.enrollment_status = 'confirmed'
           AND u.is_active = true
         GROUP BY s.student_id, s.full_name, u.email, s.phone,
                  e.enrollment_id, e.enrollment_date, e.confirmation_date
         ORDER BY s.full_name ASC`,
        [batch_id]
      );

      res.json({
        success: true,
        data: {
          batch: {
            batch_id: batchResult.rows[0].batch_id,
            batch_name: batchResult.rows[0].batch_name,
            course_name: batchResult.rows[0].course_name,
            course_code: batchResult.rows[0].course_code,
            start_date: batchResult.rows[0].start_date,
            end_date: batchResult.rows[0].end_date
          },
          students: studentsResult.rows,
          total_students: studentsResult.rows.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = MentorController;