const db = require('../config/database');

class Course {
  static async create(courseName, courseCode, description, durationWeeks, price) {
    const result = await db.query(
      `INSERT INTO courses 
       (course_name, course_code, description, duration_weeks, price)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [courseName, courseCode, description, durationWeeks, price]
    );
    return result.rows[0];
  }

  static async findById(courseId) {
    const result = await db.query(
      'SELECT * FROM courses WHERE course_id = $1',
      [courseId]
    );
    return result.rows[0];
  }

  static async findAll() {
    const result = await db.query(
      `SELECT 
        c.*,
        COUNT(DISTINCT b.batch_id) as total_batches,
        COUNT(DISTINCT e.enrollment_id) as total_enrollments
       FROM courses c
       LEFT JOIN batches b ON c.course_id = b.course_id
       LEFT JOIN enrollments e ON c.course_id = e.course_id
       GROUP BY c.course_id
       ORDER BY c.created_at DESC`
    );
    return result.rows;
  }

  static async update(courseId, data) {
    const { course_name, description, duration_weeks, price } = data;
    const result = await db.query(
      `UPDATE courses 
       SET course_name = COALESCE($1, course_name),
           description = COALESCE($2, description),
           duration_weeks = COALESCE($3, duration_weeks),
           price = COALESCE($4, price),
           updated_at = CURRENT_TIMESTAMP
       WHERE course_id = $5
       RETURNING *`,
      [course_name, description, duration_weeks, price, courseId]
    );
    return result.rows[0];
  }
}

module.exports = Course;