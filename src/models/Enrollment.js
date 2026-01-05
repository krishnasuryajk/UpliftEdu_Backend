const db = require('../config/database');

class Enrollment {
  static async create(studentId, courseId, batchId = null) {
    const result = await db.query(
      `INSERT INTO enrollments (student_id, course_id, batch_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [studentId, courseId, batchId]
    );
    return result.rows[0];
  }

  static async findById(enrollmentId) {
    const result = await db.query(
      `SELECT 
        e.*,
        s.full_name as student_name,
        u.email as student_email,
        c.course_name,
        b.batch_name
       FROM enrollments e
       LEFT JOIN students s ON e.student_id = s.student_id
       LEFT JOIN users u ON s.user_id = u.user_id
       LEFT JOIN courses c ON e.course_id = c.course_id
       LEFT JOIN batches b ON e.batch_id = b.batch_id
       WHERE e.enrollment_id = $1`,
      [enrollmentId]
    );
    return result.rows[0];
  }

  static async updateStatus(enrollmentId, status, salesId = null, notes = null) {
    const result = await db.query(
      `UPDATE enrollments 
       SET enrollment_status = $1,
           sales_contact_id = COALESCE($2, sales_contact_id),
           notes = COALESCE($3, notes),
           updated_at = CURRENT_TIMESTAMP
       WHERE enrollment_id = $4
       RETURNING *`,
      [status, salesId, notes, enrollmentId]
    );
    return result.rows[0];
  }

  static async confirm(enrollmentId, amountPaid, batchId, salesId) {
    const result = await db.query(
      `UPDATE enrollments 
       SET enrollment_status = 'confirmed',
           payment_status = 'paid',
           amount_paid = $1,
           batch_id = $2,
           sales_contact_id = $3,
           confirmation_date = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE enrollment_id = $4
       RETURNING *`,
      [amountPaid, batchId, salesId, enrollmentId]
    );
    return result.rows[0];
  }

  static async getAllWithFilters(filters = {}) {
    const { status, search, salesId, limit = 10, offset = 0 } = filters;
    
    let query = `
      SELECT 
        e.*,
        s.full_name as student_name,
        u.email as student_email,
        c.course_name,
        b.batch_name
      FROM enrollments e
      LEFT JOIN students s ON e.student_id = s.student_id
      LEFT JOIN users u ON s.user_id = u.user_id
      LEFT JOIN courses c ON e.course_id = c.course_id
      LEFT JOIN batches b ON e.batch_id = b.batch_id
      WHERE 1=1
    `;
    
    const params = [];
    let paramCount = 1;
    
    if (status) {
      query += ` AND e.enrollment_status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }
    
    if (salesId) {
      query += ` AND e.sales_contact_id = $${paramCount}`;
      params.push(salesId);
      paramCount++;
    }
    
    if (search) {
      query += ` AND (s.full_name ILIKE $${paramCount} OR u.email ILIKE $${paramCount})`;
      params.push(`%${search}%`);
      paramCount++;
    }
    
    query += ` ORDER BY e.enrollment_date DESC LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
    params.push(limit, offset);
    
    const result = await db.query(query, params);
    return result.rows;
  }
}

module.exports = Enrollment;