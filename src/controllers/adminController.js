const db = require('../config/database');
const AuthService = require('../services/authService');

class AdminController {

  // Create Sales Account
  static async createSalesAccount(req, res, next) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const { email, full_name, phone, employee_id } = req.body;

      // Check if email exists
      const existingUser = await client.query(
        'SELECT user_id FROM users WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }

      // Generate password
      const plainPassword = AuthService.generatePassword();
      const passwordHash = await AuthService.hashPassword(plainPassword);

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, 'sales', true)
         RETURNING user_id, email, role`,
        [email, passwordHash]
      );

      const user = userResult.rows[0];

      // Create sales profile
      const salesResult = await client.query(
        `INSERT INTO sales_team (user_id, full_name, phone, employee_id)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [user.user_id, full_name, phone, employee_id]
      );

      await client.query('COMMIT');

      // Send credentials email
      await AuthService.sendCredentialsEmail(email, plainPassword, 'sales');

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'CREATE_SALES_ACCOUNT',
          'user',
          user.user_id,
          JSON.stringify({ email, full_name })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Sales account created successfully. Credentials sent via email.',
        data: {
          user,
          profile: salesResult.rows[0],
          temporary_password: plainPassword // Only for testing
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Create Mentor Account
  static async createMentorAccount(req, res, next) {
    const client = await db.pool.connect();

    try {
      await client.query('BEGIN');

      const { email, full_name, phone, specialization, bio } = req.body;

      // Check if email exists
      const existingUser = await client.query(
        'SELECT user_id FROM users WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Email already exists'
        });
      }

      // Generate password
      const plainPassword = AuthService.generatePassword();
      const passwordHash = await AuthService.hashPassword(plainPassword);

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, 'mentor', true)
         RETURNING user_id, email, role`,
        [email, passwordHash]
      );

      const user = userResult.rows[0];

      // Create mentor profile
      const mentorResult = await client.query(
        `INSERT INTO mentors (user_id, full_name, phone, specialization, bio)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [user.user_id, full_name, phone, specialization, bio]
      );

      await client.query('COMMIT');

      // Send credentials email
      await AuthService.sendCredentialsEmail(email, plainPassword, 'mentor');

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'CREATE_MENTOR_ACCOUNT',
          'user',
          user.user_id,
          JSON.stringify({ email, full_name })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Mentor account created successfully. Credentials sent via email.',
        data: {
          user,
          profile: mentorResult.rows[0],
          temporary_password: plainPassword // Only for testing
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }

  // Get all sales team members
  static async getAllSalesMembers(req, res, next) {
    try {
      const result = await db.query(
        `SELECT 
          s.sales_id,
          s.full_name,
          s.phone,
          s.employee_id,
          u.email,
          u.is_active,
          u.created_at,
          COUNT(e.enrollment_id) as total_enrollments,
          SUM(CASE WHEN e.payment_status = 'paid' THEN 1 ELSE 0 END) as confirmed_enrollments
         FROM sales_team s
         JOIN users u ON s.user_id = u.user_id
         LEFT JOIN enrollments e ON s.sales_id = e.sales_contact_id
         GROUP BY s.sales_id, s.full_name, s.phone, s.employee_id, u.email, u.is_active, u.created_at
         ORDER BY s.created_at DESC`
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Create Course
  static async createCourse(req, res, next) {
    try {
      const { course_name, course_code, description, duration_weeks, price } = req.body;

      const result = await db.query(
        `INSERT INTO courses (course_name, course_code, description, duration_weeks, price)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [course_name, course_code, description, duration_weeks, price]
      );

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'CREATE_COURSE',
          'course',
          result.rows[0].course_id,
          JSON.stringify({ course_name, course_code })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Course created successfully',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }

  // Create Batch
  static async createBatch(req, res, next) {
    try {
      const { course_id, batch_name, start_date, end_date, max_students } = req.body;

      const result = await db.query(
        `INSERT INTO batches (course_id, batch_name, start_date, end_date, max_students)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [course_id, batch_name, start_date, end_date, max_students]
      );

      res.status(201).json({
        success: true,
        message: 'Batch created successfully',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all courses
  static async getAllCourses(req, res, next) {
    try {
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

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all batches
  static async getAllBatches(req, res, next) {
    try {
      const { course_id } = req.query;

      let query = `
        SELECT 
          b.*,
          c.course_name,
          COUNT(DISTINCT e.enrollment_id) as enrolled_students
        FROM batches b
        JOIN courses c ON b.course_id = c.course_id
        LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.enrollment_status = 'confirmed'
        WHERE 1=1
      `;

      const params = [];
      if (course_id) {
        query += ` AND b.course_id = $1`;
        params.push(course_id);
      }

      query += ` GROUP BY b.batch_id, c.course_name ORDER BY b.start_date DESC`;

      const result = await db.query(query, params);

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  // Assign mentor to batch
  static async assignMentorToBatch(req, res, next) {
    try {
      const { mentor_id, batch_id } = req.body;
      const adminId = req.user.profileId;

      // Check if already assigned
      const existingAssignment = await db.query(
        `SELECT assignment_id FROM mentor_batch_assignments
       WHERE mentor_id = $1 AND batch_id = $2`,
        [mentor_id, batch_id]
      );

      if (existingAssignment.rows.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Mentor is already assigned to this batch'
        });
      }

      // Create assignment
      const result = await db.query(
        `INSERT INTO mentor_batch_assignments (mentor_id, batch_id, assigned_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
        [mentor_id, batch_id, adminId]
      );

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'ASSIGN_MENTOR_TO_BATCH',
          'mentor_batch_assignment',
          result.rows[0].assignment_id,
          JSON.stringify({ mentor_id, batch_id })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Mentor assigned to batch successfully',
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }

  // Get all mentors
  static async getAllMentors(req, res, next) {
    try {
      const result = await db.query(
        `SELECT 
        m.mentor_id,
        m.full_name,
        m.phone,
        m.specialization,
        u.email,
        u.is_active,
        u.created_at,
        COUNT(DISTINCT mba.batch_id) as assigned_batches
       FROM mentors m
       JOIN users u ON m.user_id = u.user_id
       LEFT JOIN mentor_batch_assignments mba ON m.mentor_id = mba.mentor_id
       GROUP BY m.mentor_id, m.full_name, m.phone, m.specialization, u.email, u.is_active, u.created_at
       ORDER BY m.created_at DESC`
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }


}

module.exports = AdminController;