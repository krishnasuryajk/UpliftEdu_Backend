const db = require('../config/database');
const logger = require('../config/logger');

class Chapter {
  /**
   * Create a new chapter for a course
   */
  static async create(courseId, chapterNumber, chapterTitle, description = null, durationHours = null, orderSequence = null) {
    try {
      // If order_sequence not provided, use chapter_number
      const order = orderSequence !== null ? orderSequence : chapterNumber;

      const result = await db.query(
        `INSERT INTO course_chapters 
         (course_id, chapter_number, chapter_title, description, duration_hours, order_sequence)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [courseId, chapterNumber, chapterTitle, description, durationHours, order]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating chapter', { error: error.message, courseId, chapterNumber });
      throw error;
    }
  }

  /**
   * Find chapter by ID
   */
  static async findById(chapterId) {
    try {
      const result = await db.query(
        `SELECT 
          ch.*,
          c.course_name,
          c.course_code
         FROM course_chapters ch
         JOIN courses c ON ch.course_id = c.course_id
         WHERE ch.chapter_id = $1`,
        [chapterId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error finding chapter', { error: error.message, chapterId });
      throw error;
    }
  }

  /**
   * Get all chapters for a course
   */
  static async findByCourse(courseId, includeInactive = false) {
    try {
      let query = `
        SELECT 
          ch.*,
          c.course_name,
          c.course_code
         FROM course_chapters ch
         JOIN courses c ON ch.course_id = c.course_id
         WHERE ch.course_id = $1
      `;

      const params = [courseId];

      if (!includeInactive) {
        query += ` AND ch.is_active = TRUE`;
      }

      query += ` ORDER BY ch.order_sequence ASC, ch.chapter_number ASC`;

      const result = await db.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Error finding chapters by course', { error: error.message, courseId });
      throw error;
    }
  }

  /**
   * Update chapter
   */
  static async update(chapterId, data) {
    try {
      const {
        chapter_number,
        chapter_title,
        description,
        duration_hours,
        order_sequence,
        is_active
      } = data;

      const result = await db.query(
        `UPDATE course_chapters 
         SET chapter_number = COALESCE($1, chapter_number),
             chapter_title = COALESCE($2, chapter_title),
             description = COALESCE($3, description),
             duration_hours = COALESCE($4, duration_hours),
             order_sequence = COALESCE($5, order_sequence),
             is_active = COALESCE($6, is_active),
             updated_at = CURRENT_TIMESTAMP
         WHERE chapter_id = $7
         RETURNING *`,
        [chapter_number, chapter_title, description, duration_hours, order_sequence, is_active, chapterId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error updating chapter', { error: error.message, chapterId });
      throw error;
    }
  }

  /**
   * Delete chapter
   */
  static async delete(chapterId) {
    try {
      const result = await db.query(
        `DELETE FROM course_chapters WHERE chapter_id = $1 RETURNING *`,
        [chapterId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error deleting chapter', { error: error.message, chapterId });
      throw error;
    }
  }

  /**
   * Reorder chapters (update order_sequence for multiple chapters)
   */
  static async reorder(courseId, chapterOrders) {
    // chapterOrders: [{ chapter_id: 1, order_sequence: 1 }, ...]
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      for (const { chapter_id, order_sequence } of chapterOrders) {
        await client.query(
          `UPDATE course_chapters 
           SET order_sequence = $1, updated_at = CURRENT_TIMESTAMP
           WHERE chapter_id = $2 AND course_id = $3`,
          [order_sequence, chapter_id, courseId]
        );
      }

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Error reordering chapters', { error: error.message, courseId });
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get chapter count for a course
   */
  static async getCountByCourse(courseId) {
    try {
      const result = await db.query(
        `SELECT COUNT(*) as total_chapters
         FROM course_chapters
         WHERE course_id = $1 AND is_active = TRUE`,
        [courseId]
      );
      return parseInt(result.rows[0].total_chapters);
    } catch (error) {
      logger.error('Error getting chapter count', { error: error.message, courseId });
      throw error;
    }
  }
}

module.exports = Chapter;

