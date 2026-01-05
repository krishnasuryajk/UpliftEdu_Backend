const db = require('../config/database');

class Attendance {
  static async recordStudentAttendance(studentId, sessionId, feedbackPrevious, feedbackJoining = null) {
    const result = await db.query(
      `INSERT INTO student_attendance 
       (student_id, session_id, feedback_previous_class, feedback_joining_process)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [studentId, sessionId, feedbackPrevious, feedbackJoining]
    );
    return result.rows[0];
  }

  static async checkStudentAttendance(studentId, sessionId) {
    const result = await db.query(
      `SELECT * FROM student_attendance 
       WHERE student_id = $1 AND session_id = $2`,
      [studentId, sessionId]
    );
    return result.rows[0];
  }

  static async getStudentAttendanceHistory(studentId, batchId) {
    const result = await db.query(
      `SELECT 
        cs.session_id,
        cs.session_date,
        cs.topic,
        sa.feedback_previous_class,
        sa.submitted_at,
        CASE WHEN sa.attendance_id IS NOT NULL THEN 'present' ELSE 'absent' END as status
       FROM class_sessions cs
       LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = $1
       WHERE cs.batch_id = $2 AND cs.session_date <= CURRENT_DATE
       ORDER BY cs.session_date DESC`,
      [studentId, batchId]
    );
    return result.rows;
  }

  static async recordMentorAttendance(mentorId, sessionId, feedbackPrevious) {
    const result = await db.query(
      `INSERT INTO mentor_attendance 
       (mentor_id, session_id, feedback_previous_class)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [mentorId, sessionId, feedbackPrevious]
    );
    return result.rows[0];
  }
}

module.exports = Attendance;
