const db = require('../config/database');

class ReportsController {
  
  // Get student progress report
  static async getStudentProgress(req, res, next) {
    try {
      const { student_id } = req.params;
      
      // Check if admin/sales/mentor has access
      const userRole = req.user.role;
      if (userRole === 'student' && req.user.profileId !== parseInt(student_id)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      // Get student info
      const studentResult = await db.query(
        `SELECT s.*, u.email 
         FROM students s 
         JOIN users u ON s.user_id = u.user_id 
         WHERE s.student_id = $1`,
        [student_id]
      );

      if (studentResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      const student = studentResult.rows[0];

      // Get enrolled courses with progress
      const coursesResult = await db.query(
        `SELECT 
          c.course_id,
          c.course_name,
          b.batch_id,
          b.batch_name,
          b.start_date,
          b.end_date,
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
          ) as attendance_percentage,
          COUNT(DISTINCT CASE WHEN cs.session_date <= CURRENT_DATE THEN cs.session_id END) as sessions_so_far,
          ROUND(
            CASE 
              WHEN COUNT(DISTINCT CASE WHEN cs.session_date <= CURRENT_DATE THEN cs.session_id END) > 0
              THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT CASE WHEN cs.session_date <= CURRENT_DATE THEN cs.session_id END)) * 100
              ELSE 0
            END, 2
          ) as current_attendance_percentage
        FROM enrollments e
        JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN batches b ON e.batch_id = b.batch_id
        LEFT JOIN class_sessions cs ON b.batch_id = cs.batch_id
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = e.student_id
        WHERE e.student_id = $1 AND e.enrollment_status = 'confirmed'
        GROUP BY c.course_id, c.course_name, b.batch_id, b.batch_name, 
                 b.start_date, b.end_date, e.enrollment_date, e.confirmation_date
        ORDER BY e.confirmation_date DESC`,
        [student_id]
      );

      res.json({
        success: true,
        data: {
          student,
          courses: coursesResult.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Generate batch attendance report (Admin/Mentor)
  static async generateBatchAttendanceReport(req, res, next) {
    try {
      const { batch_id } = req.params;
      const userRole = req.user.role;

      // Verify access
      if (userRole === 'mentor') {
        const mentorId = req.user.profileId;
        const assignmentCheck = await db.query(
          'SELECT assignment_id FROM mentor_batch_assignments WHERE mentor_id = $1 AND batch_id = $2',
          [mentorId, batch_id]
        );

        if (assignmentCheck.rows.length === 0) {
          return res.status(403).json({
            success: false,
            message: 'Access denied to this batch'
          });
        }
      }

      // Get batch info
      const batchResult = await db.query(
        `SELECT b.*, c.course_name 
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

      // Get all sessions
      const sessionsResult = await db.query(
        `SELECT session_id, session_date, topic
         FROM class_sessions
         WHERE batch_id = $1 AND session_date <= CURRENT_DATE
         ORDER BY session_date ASC`,
        [batch_id]
      );

      // Get student attendance matrix
      const attendanceResult = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          json_agg(
            json_build_object(
              'session_id', cs.session_id,
              'session_date', cs.session_date,
              'topic', cs.topic,
              'status', CASE WHEN sa.attendance_id IS NOT NULL THEN 'present' ELSE 'absent' END,
              'feedback', sa.feedback_previous_class
            ) ORDER BY cs.session_date
          ) as attendance_records,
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
        data: {
          batch: batchResult.rows[0],
          sessions: sessionsResult.rows,
          students: attendanceResult.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Export attendance as CSV
  static async exportAttendanceCSV(req, res, next) {
    try {
      const { batch_id } = req.params;

      // Get attendance data
      const result = await db.query(
        `SELECT 
          s.full_name as "Student Name",
          u.email as "Email",
          cs.session_date as "Date",
          cs.topic as "Topic",
          CASE WHEN sa.attendance_id IS NOT NULL THEN 'Present' ELSE 'Absent' END as "Status",
          sa.submitted_at as "Feedback Time"
        FROM enrollments e
        JOIN students s ON e.student_id = s.student_id
        JOIN users u ON s.user_id = u.user_id
        CROSS JOIN class_sessions cs
        LEFT JOIN student_attendance sa ON s.student_id = sa.student_id AND cs.session_id = sa.session_id
        WHERE e.batch_id = $1 
          AND e.enrollment_status = 'confirmed'
          AND cs.batch_id = $1
          AND cs.session_date <= CURRENT_DATE
        ORDER BY cs.session_date, s.full_name`,
        [batch_id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No attendance data found'
        });
      }

      // Convert to CSV
      const headers = Object.keys(result.rows[0]);
      const csvRows = [
        headers.join(','),
        ...result.rows.map(row => 
          headers.map(header => {
            const value = row[header];
            // Escape quotes and wrap in quotes if contains comma
            if (value === null) return '';
            const str = String(value).replace(/"/g, '""');
            return str.includes(',') ? `"${str}"` : str;
          }).join(',')
        )
      ];

      const csv = csvRows.join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=attendance_batch_${batch_id}.csv`);
      res.send(csv);
    } catch (error) {
      next(error);
    }
  }

  // Get feedback report
  static async getFeedbackReport(req, res, next) {
    try {
      const { batch_id } = req.params;
      const { type } = req.query; // 'student' or 'mentor'

      let result;

      if (type === 'student') {
        result = await db.query(
          `SELECT 
            cs.session_id,
            cs.session_date,
            cs.topic,
            s.full_name as student_name,
            sa.feedback_previous_class,
            sa.feedback_joining_process,
            sa.submitted_at
          FROM class_sessions cs
          JOIN student_attendance sa ON cs.session_id = sa.session_id
          JOIN students s ON sa.student_id = s.student_id
          WHERE cs.batch_id = $1
          ORDER BY cs.session_date DESC, s.full_name ASC`,
          [batch_id]
        );
      } else if (type === 'mentor') {
        result = await db.query(
          `SELECT 
            cs.session_id,
            cs.session_date,
            cs.topic,
            m.full_name as mentor_name,
            ma.feedback_previous_class,
            ma.posted_at
          FROM class_sessions cs
          JOIN mentor_attendance ma ON cs.session_id = ma.session_id
          JOIN mentors m ON ma.mentor_id = m.mentor_id
          WHERE cs.batch_id = $1
          ORDER BY cs.session_date DESC`,
          [batch_id]
        );
      } else {
        return res.status(400).json({
          success: false,
          message: 'Please specify type: student or mentor'
        });
      }

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get overall system statistics (Admin only)
  static async getSystemStatistics(req, res, next) {
    try {
      // Total users by role
      const usersResult = await db.query(
        `SELECT 
          role,
          COUNT(*) as count,
          COUNT(CASE WHEN is_active THEN 1 END) as active_count
         FROM users
         GROUP BY role`
      );

      // Total courses and batches
      const coursesResult = await db.query(
        `SELECT 
          COUNT(DISTINCT c.course_id) as total_courses,
          COUNT(DISTINCT b.batch_id) as total_batches
         FROM courses c
         LEFT JOIN batches b ON c.course_id = b.course_id`
      );

      // Enrollment statistics
      const enrollmentResult = await db.query(
        `SELECT 
          enrollment_status,
          COUNT(*) as count
         FROM enrollments
         GROUP BY enrollment_status`
      );

      // Revenue statistics
      const revenueResult = await db.query(
        `SELECT 
          SUM(amount_paid) as total_revenue,
          AVG(amount_paid) as avg_payment,
          COUNT(*) as paid_enrollments
         FROM enrollments
         WHERE payment_status = 'paid'`
      );

      // Overall attendance rate
      const attendanceResult = await db.query(
        `SELECT 
          COUNT(DISTINCT cs.session_id) as total_classes,
          COUNT(DISTINCT sa.attendance_id) as total_attendance,
          ROUND(
            CASE 
              WHEN COUNT(DISTINCT cs.session_id) > 0 
              THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / (COUNT(DISTINCT cs.session_id) * (SELECT COUNT(*) FROM enrollments WHERE enrollment_status = 'confirmed'))) * 100
              ELSE 0 
            END, 2
          ) as overall_attendance_rate
         FROM class_sessions cs
         LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id
         WHERE cs.session_date <= CURRENT_DATE`
      );

      res.json({
        success: true,
        data: {
          users: usersResult.rows,
          courses: coursesResult.rows[0],
          enrollments: enrollmentResult.rows,
          revenue: revenueResult.rows[0],
          attendance: attendanceResult.rows[0]
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get monthly trends (Admin)
  static async getMonthlyTrends(req, res, next) {
    try {
      const { months = 6 } = req.query;

      const result = await db.query(
        `SELECT 
          DATE_TRUNC('month', created_at) as month,
          role,
          COUNT(*) as count
         FROM users
         WHERE created_at >= CURRENT_DATE - INTERVAL '${parseInt(months)} months'
         GROUP BY DATE_TRUNC('month', created_at), role
         ORDER BY month DESC, role`
      );

      const enrollmentTrend = await db.query(
        `SELECT 
          DATE_TRUNC('month', enrollment_date) as month,
          COUNT(*) as enrollments,
          COUNT(CASE WHEN enrollment_status = 'confirmed' THEN 1 END) as confirmed,
          SUM(amount_paid) as revenue
         FROM enrollments
         WHERE enrollment_date >= CURRENT_DATE - INTERVAL '${parseInt(months)} months'
         GROUP BY DATE_TRUNC('month', enrollment_date)
         ORDER BY month DESC`
      );

      res.json({
        success: true,
        data: {
          user_growth: result.rows,
          enrollment_trend: enrollmentTrend.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = ReportsController;