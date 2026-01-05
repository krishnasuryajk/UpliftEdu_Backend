const db = require('../config/database');

class Batch {
  static async create(courseId, batchName, startDate, endDate, maxStudents) {
    const result = await db.query(
      `INSERT INTO batches 
       (course_id, batch_name, start_date, end_date, max_students)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [courseId, batchName, startDate, endDate, maxStudents]
    );
    return result.rows[0];
  }

  static async findById(batchId) {
    const result = await db.query(
      `SELECT b.*, c.course_name
       FROM batches b
       JOIN courses c ON b.course_id = c.course_id
       WHERE b.batch_id = $1`,
      [batchId]
    );
    return result.rows[0];
  }

  static async findByCourse(courseId) {
    const result = await db.query(
      `SELECT 
        b.*,
        COUNT(e.enrollment_id) as enrolled_students
       FROM batches b
       LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
       WHERE b.course_id = $1
       GROUP BY b.batch_id
       ORDER BY b.start_date DESC`,
      [courseId]
    );
    return result.rows;
  }

  static async findAll() {
    const result = await db.query(
      `SELECT 
        b.*,
        c.course_name,
        COUNT(e.enrollment_id) as enrolled_students
       FROM batches b
       JOIN courses c ON b.course_id = c.course_id
       LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
       GROUP BY b.batch_id, c.course_name
       ORDER BY b.start_date DESC`
    );
    return result.rows;
  }
}

module.exports = Batch;