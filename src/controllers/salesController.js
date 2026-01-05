const db = require('../config/database');
const AuthService = require('../services/authService');

class SalesController {
  
  // Get all enrollments for sales dashboard
  static async getAllEnrollments(req, res, next) {
    try {
      const { status, search, page = 1, limit = 10 } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT 
          e.enrollment_id,
          e.enrollment_status,
          e.payment_status,
          e.amount_paid,
          e.enrollment_date,
          e.confirmation_date,
          e.notes,
          s.student_id,
          s.full_name as student_name,
          s.phone as student_phone,
          u.email as student_email,
          c.course_id,
          c.course_name,
          c.price as course_price,
          b.batch_id,
          b.batch_name,
          b.start_date as batch_start_date,
          sales.sales_id,
          sales.full_name as sales_person_name
        FROM enrollments e
        LEFT JOIN students s ON e.student_id = s.student_id
        LEFT JOIN users u ON s.user_id = u.user_id
        LEFT JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN batches b ON e.batch_id = b.batch_id
        LEFT JOIN sales_team sales ON e.sales_contact_id = sales.sales_id
        WHERE 1=1
      `;

      const params = [];
      let paramCount = 1;

      // Filter by status
      if (status) {
        query += ` AND e.enrollment_status = $${paramCount}`;
        params.push(status);
        paramCount++;
      }

      // Search by student name or email
      if (search) {
        query += ` AND (s.full_name ILIKE $${paramCount} OR u.email ILIKE $${paramCount})`;
        params.push(`%${search}%`);
        paramCount++;
      }

      query += ` ORDER BY e.enrollment_date DESC`;
      query += ` LIMIT $${paramCount} OFFSET $${paramCount + 1}`;
      params.push(limit, offset);

      const result = await db.query(query, params);

      // Get total count
      let countQuery = `
        SELECT COUNT(*) as total
        FROM enrollments e
        LEFT JOIN students s ON e.student_id = s.student_id
        LEFT JOIN users u ON s.user_id = u.user_id
        WHERE 1=1
      `;
      const countParams = [];
      let countParamCount = 1;

      if (status) {
        countQuery += ` AND e.enrollment_status = $${countParamCount}`;
        countParams.push(status);
        countParamCount++;
      }

      if (search) {
        countQuery += ` AND (s.full_name ILIKE $${countParamCount} OR u.email ILIKE $${countParamCount})`;
        countParams.push(`%${search}%`);
      }

      const countResult = await db.query(countQuery, countParams);
      const total = parseInt(countResult.rows[0].total);

      res.json({
        success: true,
        data: {
          enrollments: result.rows,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit)
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get single enrollment details
  static async getEnrollmentById(req, res, next) {
    try {
      const { id } = req.params;

      const result = await db.query(
        `SELECT 
          e.*,
          s.student_id,
          s.full_name as student_name,
          s.phone as student_phone,
          s.date_of_birth,
          s.address,
          u.email as student_email,
          u.is_active as student_account_active,
          c.course_id,
          c.course_name,
          c.course_code,
          c.description as course_description,
          c.price as course_price,
          c.duration_weeks,
          b.batch_id,
          b.batch_name,
          b.start_date as batch_start_date,
          b.end_date as batch_end_date,
          sales.sales_id,
          sales.full_name as sales_person_name,
          sales.phone as sales_person_phone
        FROM enrollments e
        LEFT JOIN students s ON e.student_id = s.student_id
        LEFT JOIN users u ON s.user_id = u.user_id
        LEFT JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN batches b ON e.batch_id = b.batch_id
        LEFT JOIN sales_team sales ON e.sales_contact_id = sales.sales_id
        WHERE e.enrollment_id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Enrollment not found'
        });
      }

      res.json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }

  // Update enrollment status (contacted, in_process)
  static async updateEnrollmentStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { enrollment_status, notes } = req.body;
      const salesId = req.user.profileId; // Get from JWT token

      // Validate status
      const validStatuses = ['pending', 'contacted', 'in_process', 'payment_pending'];
      if (!validStatuses.includes(enrollment_status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid enrollment status'
        });
      }

      // Update enrollment
      const result = await db.query(
        `UPDATE enrollments 
         SET enrollment_status = $1,
             sales_contact_id = $2,
             notes = COALESCE($3, notes),
             updated_at = CURRENT_TIMESTAMP
         WHERE enrollment_id = $4
         RETURNING *`,
        [enrollment_status, salesId, notes, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Enrollment not found'
        });
      }

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'UPDATE_ENROLLMENT_STATUS',
          'enrollment',
          id,
          JSON.stringify({ enrollment_status, notes })
        ]
      );

      res.json({
        success: true,
        message: 'Enrollment status updated successfully',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }

  // Activate student after payment (Create account & send credentials)
  static async activateStudent(req, res, next) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      const { id } = req.params; // enrollment_id
      const { amount_paid, batch_id } = req.body;
      const salesId = req.user.profileId;

      // Get enrollment details
      const enrollmentResult = await client.query(
        `SELECT e.*, s.full_name, s.phone, u.email, u.is_active, c.price
         FROM enrollments e
         JOIN students s ON e.student_id = s.student_id
         JOIN users u ON s.user_id = u.user_id
         JOIN courses c ON e.course_id = c.course_id
         WHERE e.enrollment_id = $1`,
        [id]
      );

      if (enrollmentResult.rows.length === 0) {
        throw new Error('Enrollment not found');
      }

      const enrollment = enrollmentResult.rows[0];

      // Check if already activated
      if (enrollment.is_active) {
        return res.status(400).json({
          success: false,
          message: 'Student account is already active'
        });
      }

      // Verify payment amount
      if (amount_paid < enrollment.price) {
        return res.status(400).json({
          success: false,
          message: `Payment amount must be at least ${enrollment.price}`
        });
      }

      // Generate password and activate user account
      const plainPassword = AuthService.generatePassword();
      const passwordHash = await AuthService.hashPassword(plainPassword);

      // Activate user account
      await client.query(
        `UPDATE users 
         SET password_hash = $1, is_active = true, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = (SELECT user_id FROM students WHERE student_id = $2)`,
        [passwordHash, enrollment.student_id]
      );

      // Update enrollment
      await client.query(
        `UPDATE enrollments 
         SET enrollment_status = 'confirmed',
             payment_status = 'paid',
             amount_paid = $1,
             batch_id = $2,
             sales_contact_id = $3,
             confirmation_date = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE enrollment_id = $4`,
        [amount_paid, batch_id, salesId, id]
      );

      await client.query('COMMIT');

      // Send credentials email
      await AuthService.sendCredentialsEmail(enrollment.email, plainPassword, 'student');

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'ACTIVATE_STUDENT',
          'enrollment',
          id,
          JSON.stringify({ 
            student_email: enrollment.email,
            amount_paid,
            batch_id 
          })
        ]
      );

      res.json({
        success: true,
        message: 'Student activated successfully. Login credentials sent via email.',
        data: {
          enrollment_id: id,
          student_email: enrollment.email,
          temporary_password: plainPassword // Only for testing, remove in production
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get sales dashboard statistics
  static async getDashboardStats(req, res, next) {
    try {
      const salesId = req.user.profileId;

      // Total enrollments by status
      const statusStats = await db.query(
        `SELECT 
          enrollment_status,
          COUNT(*) as count
         FROM enrollments
         WHERE sales_contact_id = $1
         GROUP BY enrollment_status`,
        [salesId]
      );

      // Payment statistics
      const paymentStats = await db.query(
        `SELECT 
          COUNT(*) as total_confirmed,
          SUM(amount_paid) as total_revenue,
          AVG(amount_paid) as avg_payment
         FROM enrollments
         WHERE sales_contact_id = $1 AND payment_status = 'paid'`,
        [salesId]
      );

      // Recent enrollments
      const recentEnrollments = await db.query(
        `SELECT 
          e.enrollment_id,
          s.full_name as student_name,
          c.course_name,
          e.enrollment_status,
          e.enrollment_date
         FROM enrollments e
         JOIN students s ON e.student_id = s.student_id
         JOIN courses c ON e.course_id = c.course_id
         WHERE e.sales_contact_id = $1
         ORDER BY e.enrollment_date DESC
         LIMIT 5`,
        [salesId]
      );

      // Monthly enrollment trend (last 6 months)
      const monthlyTrend = await db.query(
        `SELECT 
          DATE_TRUNC('month', enrollment_date) as month,
          COUNT(*) as enrollments,
          SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) as confirmed
         FROM enrollments
         WHERE sales_contact_id = $1
           AND enrollment_date >= CURRENT_DATE - INTERVAL '6 months'
         GROUP BY DATE_TRUNC('month', enrollment_date)
         ORDER BY month DESC`,
        [salesId]
      );

      res.json({
        success: true,
        data: {
          statusBreakdown: statusStats.rows,
          paymentStats: paymentStats.rows[0],
          recentEnrollments: recentEnrollments.rows,
          monthlyTrend: monthlyTrend.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Assign enrollment to self
  static async assignToSelf(req, res, next) {
    try {
      const { id } = req.params;
      const salesId = req.user.profileId;

      const result = await db.query(
        `UPDATE enrollments 
         SET sales_contact_id = $1,
             enrollment_status = 'contacted',
             updated_at = CURRENT_TIMESTAMP
         WHERE enrollment_id = $2
         RETURNING *`,
        [salesId, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Enrollment not found'
        });
      }

      res.json({
        success: true,
        message: 'Enrollment assigned to you',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = SalesController;