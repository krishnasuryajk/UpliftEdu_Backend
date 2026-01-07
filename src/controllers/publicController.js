const db = require('../config/database');
const EmailService = require('../services/emailService');

class PublicController {
  
  static async getActiveCourses(req, res, next) {
    try {
      const result = await db.query(
        `SELECT 
          c.course_id,
          c.course_name,
          c.course_code,
          c.description,
          c.duration_weeks,
          c.price,
          COUNT(DISTINCT b.batch_id) as available_batches
         FROM courses c
         LEFT JOIN batches b ON c.course_id = b.course_id AND b.is_active = true
         WHERE c.is_active = true
         GROUP BY c.course_id
         ORDER BY c.course_name ASC`
      );

      res.json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCourseDetails(req, res, next) {
    try {
      const { course_id } = req.params;

      const courseResult = await db.query(
        'SELECT * FROM courses WHERE course_id = $1 AND is_active = true',
        [course_id]
      );

      if (courseResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      const batchesResult = await db.query(
        `SELECT 
          batch_id,
          batch_name,
          start_date,
          end_date,
          max_students,
          (SELECT COUNT(*) FROM enrollments WHERE batch_id = b.batch_id AND enrollment_status = 'confirmed') as enrolled_students
         FROM batches b
         WHERE course_id = $1 
           AND is_active = true 
           AND start_date > CURRENT_DATE
         ORDER BY start_date ASC`,
        [course_id]
      );

      // Get course chapters
      const Chapter = require('../models/Chapter');
      const chapters = await Chapter.findByCourse(course_id, false);

      res.json({
        success: true,
        data: {
          course: courseResult.rows[0],
          chapters: chapters,
          upcoming_batches: batchesResult.rows
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async submitEnrollment(req, res, next) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      const { full_name, email, phone, course_id, date_of_birth, address } = req.body;

      if (!full_name || !email || !phone || !course_id) {
        return res.status(400).json({
          success: false,
          message: 'Please provide all required fields: name, email, phone, course'
        });
      }

      const existingUser = await client.query(
        'SELECT user_id FROM users WHERE email = $1',
        [email]
      );

      let studentId;

      if (existingUser.rows.length > 0) {
        const studentResult = await client.query(
          'SELECT student_id FROM students WHERE user_id = $1',
          [existingUser.rows[0].user_id]
        );

        if (studentResult.rows.length === 0) {
          return res.status(400).json({
            success: false,
            message: 'This email is already registered with a different role'
          });
        }

        studentId = studentResult.rows[0].student_id;

        const existingEnrollment = await client.query(
          `SELECT enrollment_id FROM enrollments 
           WHERE student_id = $1 AND course_id = $2 AND enrollment_status != 'rejected'`,
          [studentId, course_id]
        );

        if (existingEnrollment.rows.length > 0) {
          return res.status(400).json({
            success: false,
            message: 'You have already enrolled in this course'
          });
        }
      } else {
        const userResult = await client.query(
          `INSERT INTO users (email, password_hash, role, is_active)
           VALUES ($1, $2, 'student', false)
           RETURNING user_id`,
          [email, 'placeholder']
        );

        const studentResult = await client.query(
          `INSERT INTO students (user_id, full_name, phone, date_of_birth, address)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING student_id`,
          [userResult.rows[0].user_id, full_name, phone, date_of_birth, address]
        );

        studentId = studentResult.rows[0].student_id;
      }

      const enrollmentResult = await client.query(
        `INSERT INTO enrollments (student_id, course_id, enrollment_status)
         VALUES ($1, $2, 'pending')
         RETURNING enrollment_id`,
        [studentId, course_id]
      );

      await client.query('COMMIT');

      const courseResult = await db.query(
        'SELECT course_name FROM courses WHERE course_id = $1',
        [course_id]
      );

      try {
        await EmailService.sendEnrollmentReceived(
          full_name,
          courseResult.rows[0].course_name,
          email
        );
      } catch (emailError) {
        console.error('Email send failed:', emailError);
      }

      res.status(201).json({
        success: true,
        message: 'Enrollment submitted successfully! Our team will contact you soon.',
        data: {
          enrollment_id: enrollmentResult.rows[0].enrollment_id
        }
      });
    } catch (error) {
      await client.query('ROLLBACK');
      next(error);
    } finally {
      client.release();
    }
  }
}

module.exports = PublicController;