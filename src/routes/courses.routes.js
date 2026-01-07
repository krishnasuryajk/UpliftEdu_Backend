const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const { validatePagination, validateCourseId } = require('../middleware/validation.middleware');
const Course = require('../models/Course');
const Chapter = require('../models/Chapter');
const db = require('../config/database');

/**
 * @swagger
 * /api/courses:
 *   get:
 *     summary: Get all courses (Common API - All authenticated users)
 *     description: Get list of all active courses with chapter counts. Available to all authenticated users (admin, sales, mentor, student).
 *     tags: [Common]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of courses retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       course_id:
 *                         type: integer
 *                       course_name:
 *                         type: string
 *                       course_code:
 *                         type: string
 *                       description:
 *                         type: string
 *                       duration_weeks:
 *                         type: integer
 *                       price:
 *                         type: number
 *                       total_chapters:
 *                         type: integer
 *                       total_batches:
 *                         type: integer
 *       401:
 *         description: Unauthorized
 */
router.get('/', authMiddleware, validatePagination, async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT 
        c.course_id,
        c.course_name,
        c.course_code,
        c.description,
        c.duration_weeks,
        c.price,
        COUNT(DISTINCT ch.chapter_id) as total_chapters,
        COUNT(DISTINCT b.batch_id) as total_batches
       FROM courses c
       LEFT JOIN course_chapters ch ON c.course_id = ch.course_id AND ch.is_active = true
       LEFT JOIN batches b ON c.course_id = b.course_id AND b.is_active = true
       WHERE c.is_active = true
       GROUP BY c.course_id, c.course_name, c.course_code, c.description, c.duration_weeks, c.price
       ORDER BY c.course_name ASC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    // Get total count for pagination
    const countResult = await db.query(
      `SELECT COUNT(DISTINCT course_id) as total
       FROM courses
       WHERE is_active = true`
    );

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].total),
        totalPages: Math.ceil(countResult.rows[0].total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/courses/{course_id}:
 *   get:
 *     summary: Get course details with chapters (Common API - All authenticated users)
 *     description: Get detailed course information including all chapters. Available to all authenticated users.
 *     tags: [Common]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: course_id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Course ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Course details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     course:
 *                       type: object
 *                     chapters:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Chapter'
 *       404:
 *         description: Course not found
 */
router.get('/:course_id', authMiddleware, validateCourseId, async (req, res, next) => {
  try {
    const { course_id } = req.params;

    // Get course details
    const course = await Course.findById(course_id);
    if (!course || !course.is_active) {
      return res.status(404).json({
        success: false,
        message: 'Course not found'
      });
    }

    // Get chapters for the course
    const chapters = await Chapter.findByCourse(course_id, false);

    // Get batches for the course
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

    res.json({
      success: true,
      data: {
        course: {
          course_id: course.course_id,
          course_name: course.course_name,
          course_code: course.course_code,
          description: course.description,
          duration_weeks: course.duration_weeks,
          price: course.price
        },
        chapters: chapters.map(ch => ({
          chapter_id: ch.chapter_id,
          chapter_number: ch.chapter_number,
          chapter_title: ch.chapter_title,
          description: ch.description,
          duration_hours: ch.duration_hours,
          order_sequence: ch.order_sequence
        })),
        upcoming_batches: batchesResult.rows
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;

