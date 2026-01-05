const db = require('../config/database');

class SearchController {
  
  // Global search (admin only)
  static async globalSearch(req, res, next) {
    try {
      const { query, type } = req.query;

      if (!query || query.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Search query must be at least 2 characters'
        });
      }

      const searchTerm = `%${query}%`;
      const results = {
        students: [],
        mentors: [],
        courses: [],
        batches: [],
        enrollments: []
      };

      // Search students
      if (!type || type === 'students') {
        const studentResult = await db.query(
          `SELECT 
            s.student_id,
            s.full_name,
            u.email,
            s.phone,
            'student' as result_type
           FROM students s
           JOIN users u ON s.user_id = u.user_id
           WHERE s.full_name ILIKE $1 
              OR u.email ILIKE $1 
              OR s.phone ILIKE $1
           LIMIT 10`,
          [searchTerm]
        );
        results.students = studentResult.rows;
      }

      // Search mentors
      if (!type || type === 'mentors') {
        const mentorResult = await db.query(
          `SELECT 
            m.mentor_id,
            m.full_name,
            u.email,
            m.specialization,
            'mentor' as result_type
           FROM mentors m
           JOIN users u ON m.user_id = u.user_id
           WHERE m.full_name ILIKE $1 
              OR u.email ILIKE $1 
              OR m.specialization ILIKE $1
           LIMIT 10`,
          [searchTerm]
        );
        results.mentors = mentorResult.rows;
      }

      // Search courses
      if (!type || type === 'courses') {
        const courseResult = await db.query(
          `SELECT 
            course_id,
            course_name,
            course_code,
            description,
            'course' as result_type
           FROM courses
           WHERE course_name ILIKE $1 
              OR course_code ILIKE $1 
              OR description ILIKE $1
           LIMIT 10`,
          [searchTerm]
        );
        results.courses = courseResult.rows;
      }

      // Search batches
      if (!type || type === 'batches') {
        const batchResult = await db.query(
          `SELECT 
            b.batch_id,
            b.batch_name,
            c.course_name,
            'batch' as result_type
           FROM batches b
           JOIN courses c ON b.course_id = c.course_id
           WHERE b.batch_name ILIKE $1
           LIMIT 10`,
          [searchTerm]
        );
        results.batches = batchResult.rows;
      }

      // Count total results
      const totalResults = 
        results.students.length +
        results.mentors.length +
        results.courses.length +
        results.batches.length;

      res.json({
        success: true,
        data: {
          query,
          totalResults,
          results
        }
      });
    } catch (error) {
      next(error);
    }
  }

  // Advanced student search with filters
  static async advancedStudentSearch(req, res, next) {
    try {
      const { 
        name, 
        email, 
        course_id, 
        batch_id, 
        enrollment_status,
        min_attendance,
        max_attendance,
        page = 1,
        limit = 20
      } = req.query;

      const offset = (page - 1) * limit;
      let whereConditions = ['e.enrollment_status IS NOT NULL'];
      let params = [];
      let paramCount = 1;

      if (name) {
        whereConditions.push(`s.full_name ILIKE $${paramCount}`);
        params.push(`%${name}%`);
        paramCount++;
      }

      if (email) {
        whereConditions.push(`u.email ILIKE $${paramCount}`);
        params.push(`%${email}%`);
        paramCount++;
      }

      if (course_id) {
        whereConditions.push(`e.course_id = $${paramCount}`);
        params.push(course_id);
        paramCount++;
      }

      if (batch_id) {
        whereConditions.push(`e.batch_id = $${paramCount}`);
        params.push(batch_id);
        paramCount++;
      }

      if (enrollment_status) {
        whereConditions.push(`e.enrollment_status = $${paramCount}`);
        params.push(enrollment_status);
        paramCount++;
      }

      const query = `
        SELECT 
          s.student_id,
          s.full_name,
          u.email,
          s.phone,
          c.course_name,
          b.batch_name,
          e.enrollment_status,
          e.enrollment_date,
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
        LEFT JOIN courses c ON e.course_id = c.course_id
        LEFT JOIN batches b ON e.batch_id = b.batch_id
        LEFT JOIN class_sessions cs ON b.batch_id = cs.batch_id AND cs.session_date <= CURRENT_DATE
        LEFT JOIN student_attendance sa ON cs.session_id = sa.session_id AND sa.student_id = s.student_id
        WHERE ${whereConditions.join(' AND ')}
        GROUP BY s.student_id, s.full_name, u.email, s.phone, c.course_name, b.batch_name, 
                 e.enrollment_status, e.enrollment_date
        ${min_attendance ? `HAVING ROUND(
          CASE 
            WHEN COUNT(DISTINCT cs.session_id) > 0 
            THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
            ELSE 0 
          END, 2) >= ${parseFloat(min_attendance)}` : ''}
        ${max_attendance ? `${min_attendance ? 'AND' : 'HAVING'} ROUND(
          CASE 
            WHEN COUNT(DISTINCT cs.session_id) > 0 
            THEN (COUNT(DISTINCT sa.attendance_id)::DECIMAL / COUNT(DISTINCT cs.session_id)) * 100
            ELSE 0 
          END, 2) <= ${parseFloat(max_attendance)}` : ''}
        ORDER BY s.full_name
        LIMIT $${paramCount} OFFSET $${paramCount + 1}
      `;

      params.push(limit, offset);
      const result = await db.query(query, params);

      res.json({
        success: true,
        data: {
          students: result.rows,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total: result.rows.length
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = SearchController;
