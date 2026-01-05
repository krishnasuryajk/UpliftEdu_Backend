const db = require('../config/database');

class Student {
  static async create(userId, fullName, phone, dateOfBirth = null, address = null) {
    const result = await db.query(
      `INSERT INTO students (user_id, full_name, phone, date_of_birth, address)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [userId, fullName, phone, dateOfBirth, address]
    );
    return result.rows[0];
  }

  static async findByUserId(userId) {
    const result = await db.query(
      'SELECT * FROM students WHERE user_id = $1',
      [userId]
    );
    return result.rows[0];
  }

  static async findById(studentId) {
    const result = await db.query(
      'SELECT * FROM students WHERE student_id = $1',
      [studentId]
    );
    return result.rows[0];
  }

  static async update(studentId, data) {
    const { full_name, phone, date_of_birth, address } = data;
    const result = await db.query(
      `UPDATE students 
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           date_of_birth = COALESCE($3, date_of_birth),
           address = COALESCE($4, address),
           updated_at = CURRENT_TIMESTAMP
       WHERE student_id = $5
       RETURNING *`,
      [full_name, phone, date_of_birth, address, studentId]
    );
    return result.rows[0];
  }

  static async getEnrolledCourses(studentId) {
    const result = await db.query(
      `SELECT 
        e.enrollment_id,
        c.course_id,
        c.course_name,
        b.batch_id,
        b.batch_name
       FROM enrollments e
       JOIN courses c ON e.course_id = c.course_id
       LEFT JOIN batches b ON e.batch_id = b.batch_id
       WHERE e.student_id = $1 AND e.enrollment_status = 'confirmed'`,
      [studentId]
    );
    return result.rows;
  }
}

module.exports = Student;