const db = require('../config/database');
const AuthService = require('../services/authService');
const Chapter = require('../models/Chapter');
const Course = require('../models/Course');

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

  // ==================== Chapter Management ====================

  // Create Chapter for Course
  static async createChapter(req, res, next) {
    try {
      const { course_id } = req.params;
      const { chapter_number, chapter_title, description, duration_hours, order_sequence } = req.body;

      // Validate course exists
      const course = await Course.findById(course_id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      // Create chapter
      const chapter = await Chapter.create(
        course_id,
        chapter_number,
        chapter_title,
        description,
        duration_hours,
        order_sequence
      );

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'CREATE_CHAPTER',
          'chapter',
          chapter.chapter_id,
          JSON.stringify({ course_id, chapter_number, chapter_title })
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Chapter created successfully',
        data: chapter
      });
    } catch (error) {
      // Handle unique constraint violations
      if (error.code === '23505') {
        if (error.constraint === 'unique_course_chapter_number') {
          return res.status(400).json({
            success: false,
            message: 'Chapter number already exists for this course'
          });
        }
        if (error.constraint === 'unique_course_chapter_order') {
          return res.status(400).json({
            success: false,
            message: 'Order sequence already exists for this course'
          });
        }
      }
      next(error);
    }
  }

  // Get all chapters for a course
  static async getCourseChapters(req, res, next) {
    try {
      const { course_id } = req.params;
      const { include_inactive } = req.query;

      // Validate course exists
      const course = await Course.findById(course_id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      const chapters = await Chapter.findByCourse(course_id, include_inactive === 'true');

      res.json({
        success: true,
        data: {
          course: {
            course_id: course.course_id,
            course_name: course.course_name,
            course_code: course.course_code
          },
          chapters,
          total_chapters: chapters.length
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Get single chapter
  static async getChapter(req, res, next) {
    try {
      const { chapter_id } = req.params;

      const chapter = await Chapter.findById(chapter_id);
      if (!chapter) {
        return res.status(404).json({
          success: false,
          message: 'Chapter not found'
        });
      }

      res.json({
        success: true,
        data: chapter
      });
    } catch (error) {
      next(error);
    }
  }

  // Update chapter
  static async updateChapter(req, res, next) {
    try {
      const { chapter_id } = req.params;
      const updateData = req.body;

      // Check if chapter exists
      const existingChapter = await Chapter.findById(chapter_id);
      if (!existingChapter) {
        return res.status(404).json({
          success: false,
          message: 'Chapter not found'
        });
      }

      // Update chapter
      const updatedChapter = await Chapter.update(chapter_id, updateData);

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'UPDATE_CHAPTER',
          'chapter',
          chapter_id,
          JSON.stringify(updateData)
        ]
      );

      res.json({
        success: true,
        message: 'Chapter updated successfully',
        data: updatedChapter
      });
    } catch (error) {
      if (error.code === '23505') {
        if (error.constraint === 'unique_course_chapter_number') {
          return res.status(400).json({
            success: false,
            message: 'Chapter number already exists for this course'
          });
        }
        if (error.constraint === 'unique_course_chapter_order') {
          return res.status(400).json({
            success: false,
            message: 'Order sequence already exists for this course'
          });
        }
      }
      next(error);
    }
  }

  // Delete chapter
  static async deleteChapter(req, res, next) {
    try {
      const { chapter_id } = req.params;

      // Check if chapter exists
      const chapter = await Chapter.findById(chapter_id);
      if (!chapter) {
        return res.status(404).json({
          success: false,
          message: 'Chapter not found'
        });
      }

      // Delete chapter
      await Chapter.delete(chapter_id);

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'DELETE_CHAPTER',
          'chapter',
          chapter_id,
          JSON.stringify({ course_id: chapter.course_id, chapter_title: chapter.chapter_title })
        ]
      );

      res.json({
        success: true,
        message: 'Chapter deleted successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  // Reorder chapters
  static async reorderChapters(req, res, next) {
    try {
      const { course_id } = req.params;
      const { chapters } = req.body; // [{ chapter_id: 1, order_sequence: 1 }, ...]

      if (!Array.isArray(chapters) || chapters.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Chapters array is required'
        });
      }

      // Validate course exists
      const course = await Course.findById(course_id);
      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      // Reorder chapters
      await Chapter.reorder(course_id, chapters);

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.userId,
          'REORDER_CHAPTERS',
          'course',
          course_id,
          JSON.stringify({ chapters })
        ]
      );

      res.json({
        success: true,
        message: 'Chapters reordered successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  // Get students in a batch
  static async getBatchStudents(req, res, next) {
    try {
      const { batch_id } = req.params;

      // Verify batch exists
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
          s.date_of_birth,
          s.address,
          e.enrollment_id,
          e.enrollment_date,
          e.confirmation_date,
          e.amount_paid,
          e.payment_status,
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
         GROUP BY s.student_id, s.full_name, u.email, s.phone, s.date_of_birth, s.address,
                  e.enrollment_id, e.enrollment_date, e.confirmation_date, e.amount_paid, e.payment_status
         ORDER BY s.full_name ASC`,
        [batch_id]
      );

      res.json({
        success: true,
        data: {
          batch: batchResult.rows[0],
          students: studentsResult.rows,
          total_students: studentsResult.rows.length,
          max_students: batchResult.rows[0].max_students,
          available_slots: batchResult.rows[0].max_students - studentsResult.rows.length
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AdminController;