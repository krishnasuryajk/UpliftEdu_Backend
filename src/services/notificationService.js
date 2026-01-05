const db = require('../config/database');
const EmailService = require('./emailService');

class NotificationService {
  
  // Send class reminders to students (run daily via cron)
  static async sendClassReminders() {
    try {
      console.log('📧 Sending class reminders...');

      // Get all classes scheduled for tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = tomorrow.toISOString().split('T')[0];

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.description,
          s.student_id,
          s.full_name as student_name,
          u.email as student_email,
          c.course_name,
          b.batch_name
        FROM class_sessions cs
        JOIN batches b ON cs.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN enrollments e ON b.batch_id = e.batch_id
        JOIN students s ON e.student_id = s.student_id
        JOIN users u ON s.user_id = u.user_id
        WHERE cs.session_date = $1
          AND e.enrollment_status = 'confirmed'
          AND u.is_active = true
        ORDER BY cs.session_time, s.full_name`,
        [tomorrowDate]
      );

      let sentCount = 0;
      const errors = [];

      for (const record of result.rows) {
        try {
          await EmailService.sendClassReminder(
            record.student_name,
            record.student_email,
            record.topic,
            record.session_date,
            record.session_time
          );
          sentCount++;
        } catch (error) {
          console.error(`Failed to send reminder to ${record.student_email}:`, error);
          errors.push({ email: record.student_email, error: error.message });
        }
      }

      console.log(`✅ Sent ${sentCount} class reminders`);
      if (errors.length > 0) {
        console.log(`⚠️ ${errors.length} failed:`, errors);
      }

      return {
        sent: sentCount,
        failed: errors.length,
        errors
      };
    } catch (error) {
      console.error('❌ Error sending class reminders:', error);
      throw error;
    }
  }

  // Send mentor reminder to post live link
  static async sendMentorReminders() {
    try {
      console.log('📧 Sending mentor reminders...');

      // Get classes scheduled for today where mentor hasn't posted link yet
      const today = new Date().toISOString().split('T')[0];

      const result = await db.query(
        `SELECT 
          cs.session_id,
          cs.session_date,
          cs.session_time,
          cs.topic,
          cs.live_link,
          m.mentor_id,
          m.full_name as mentor_name,
          u.email as mentor_email,
          c.course_name,
          b.batch_name,
          COUNT(sa.attendance_id) as students_ready
        FROM class_sessions cs
        JOIN batches b ON cs.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN mentor_batch_assignments mba ON b.batch_id = mba.batch_id
        JOIN mentors m ON mba.mentor_id = m.mentor_id
        JOIN users u ON m.user_id = u.user_id
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id
        LEFT JOIN mentor_attendance ma ON cs.session_id = ma.session_id AND ma.mentor_id = m.mentor_id
        WHERE cs.session_date = $1
          AND cs.live_link IS NULL
          AND ma.mentor_attendance_id IS NULL
          AND u.is_active = true
        GROUP BY cs.session_id, cs.session_date, cs.session_time, cs.topic, cs.live_link,
                 m.mentor_id, m.full_name, u.email, c.course_name, b.batch_name`,
        [today]
      );

      let sentCount = 0;

      for (const record of result.rows) {
        try {
          const html = `
            <h2>Hello ${record.mentor_name},</h2>
            <p>This is a reminder about today's class:</p>
            <div style="background: #f0f0f0; padding: 15px; margin: 20px 0;">
              <p><strong>Course:</strong> ${record.course_name}</p>
              <p><strong>Batch:</strong> ${record.batch_name}</p>
              <p><strong>Topic:</strong> ${record.topic}</p>
              <p><strong>Time:</strong> ${record.session_time}</p>
              <p><strong>Students Ready:</strong> ${record.students_ready} (submitted feedback)</p>
            </div>
            <p>Please login to post the live class link!</p>
            <p><a href="${process.env.FRONTEND_URL}/mentor/dashboard">Go to Dashboard →</a></p>
          `;

          await EmailService.sendEmail(
            record.mentor_email,
            `⏰ Reminder: Post Live Link for ${record.topic}`,
            html
          );
          sentCount++;
        } catch (error) {
          console.error(`Failed to send reminder to ${record.mentor_email}:`, error);
        }
      }

      console.log(`✅ Sent ${sentCount} mentor reminders`);
      return { sent: sentCount };
    } catch (error) {
      console.error('❌ Error sending mentor reminders:', error);
      throw error;
    }
  }

  // Send weekly progress report to students
  static async sendWeeklyProgressReports() {
    try {
      console.log('📊 Sending weekly progress reports...');

      const result = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          COUNT(DISTINCT cs.session_id) as total_classes_this_week,
          COUNT(DISTINCT sa.attendance_id) as attended_this_week,
          c.course_name,
          b.batch_name
        FROM students s
        JOIN users u ON s.user_id = u.user_id
        JOIN enrollments e ON s.student_id = e.student_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN class_sessions cs ON b.batch_id = cs.batch_id
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = s.student_id
        WHERE e.enrollment_status = 'confirmed'
          AND u.is_active = true
          AND cs.session_date >= CURRENT_DATE - INTERVAL '7 days'
          AND cs.session_date <= CURRENT_DATE
        GROUP BY s.student_id, s.full_name, u.email, c.course_name, b.batch_name
        HAVING COUNT(DISTINCT cs.session_id) > 0`
      );

      let sentCount = 0;

      for (const record of result.rows) {
        const attendancePercentage = ((record.attended_this_week / record.total_classes_this_week) * 100).toFixed(1);

        const html = `
          <h2>Hello ${record.full_name},</h2>
          <p>Here's your weekly progress report:</p>
          <div style="background: #f0f0f0; padding: 20px; margin: 20px 0; border-radius: 5px;">
            <h3>📊 This Week's Stats</h3>
            <p><strong>Course:</strong> ${record.course_name}</p>
            <p><strong>Batch:</strong> ${record.batch_name}</p>
            <p><strong>Classes This Week:</strong> ${record.total_classes_this_week}</p>
            <p><strong>Classes Attended:</strong> ${record.attended_this_week}</p>
            <p><strong>Attendance:</strong> ${attendancePercentage}%</p>
          </div>
          ${attendancePercentage < 75 ? 
            '<p style="color: #ff5722;"><strong>⚠️ Your attendance is below 75%. Please try to attend more classes!</strong></p>' : 
            '<p style="color: #4caf50;"><strong>✅ Great job! Keep up the good attendance!</strong></p>'
          }
          <p><a href="${process.env.FRONTEND_URL}/student/dashboard">View Full Dashboard →</a></p>
        `;

        try {
          await EmailService.sendEmail(
            record.email,
            `📊 Your Weekly Progress Report`,
            html
          );
          sentCount++;
        } catch (error) {
          console.error(`Failed to send progress report to ${record.email}:`, error);
        }
      }

      console.log(`✅ Sent ${sentCount} progress reports`);
      return { sent: sentCount };
    } catch (error) {
      console.error('❌ Error sending progress reports:', error);
      throw error;
    }
  }

  // Send low attendance warning
  static async sendLowAttendanceWarnings() {
    try {
      console.log('⚠️ Sending low attendance warnings...');

      const result = await db.query(
        `SELECT 
          s.student_id,
          s.full_name,
          u.email,
          c.course_name,
          b.batch_name,
          COUNT(DISTINCT cs.session_id) as total_classes,
          COUNT(DISTINCT sa.attendance_id) as attended_classes,
          ROUND(
            CASE 
              WHEN COUNT(DISTINCT cs.session_id) > 0 
              THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
              ELSE 0 
            END, 2
          ) as attendance_percentage
        FROM students s
        JOIN users u ON s.user_id = u.user_id
        JOIN enrollments e ON s.student_id = e.student_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN class_sessions cs ON b.batch_id = cs.batch_id AND cs.session_date <= CURRENT_DATE
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = s.student_id
        WHERE e.enrollment_status = 'confirmed'
          AND u.is_active = true
        GROUP BY s.student_id, s.full_name, u.email, c.course_name, b.batch_name
        HAVING ROUND(
          CASE 
            WHEN COUNT(DISTINCT cs.session_id) > 0 
            THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
            ELSE 0 
          END, 2
        ) < 75 AND COUNT(DISTINCT cs.session_id) >= 5`
      );

      let sentCount = 0;

      for (const record of result.rows) {
        const html = `
          <h2>Hello ${record.full_name},</h2>
          <div style="background: #fff3cd; padding: 20px; margin: 20px 0; border-left: 4px solid #ff9800;">
            <h3>⚠️ Attendance Warning</h3>
            <p>Your attendance has fallen below the required 75% threshold.</p>
          </div>
          <div style="background: #f0f0f0; padding: 15px; margin: 20px 0;">
            <p><strong>Course:</strong> ${record.course_name}</p>
            <p><strong>Total Classes:</strong> ${record.total_classes}</p>
            <p><strong>Attended:</strong> ${record.attended_classes}</p>
            <p><strong>Attendance:</strong> ${record.attendance_percentage}%</p>
            <p><strong>Required:</strong> 75%</p>
          </div>
          <p><strong>What you need to do:</strong></p>
          <ul>
            <li>Attend all upcoming classes</li>
            <li>Submit feedback on time</li>
            <li>Contact your mentor if you need help</li>
          </ul>
          <p>Maintaining good attendance is important for your learning and certification.</p>
          <p><a href="${process.env.FRONTEND_URL}/student/dashboard">View Your Dashboard →</a></p>
        `;

        try {
          await EmailService.sendEmail(
            record.email,
            `⚠️ Attendance Warning - Action Required`,
            html
          );
          sentCount++;
        } catch (error) {
          console.error(`Failed to send warning to ${record.email}:`, error);
        }
      }

      console.log(`✅ Sent ${sentCount} attendance warnings`);
      return { sent: sentCount };
    } catch (error) {
      console.error('❌ Error sending attendance warnings:', error);
      throw error;
    }
  }
}

module.exports = NotificationService;