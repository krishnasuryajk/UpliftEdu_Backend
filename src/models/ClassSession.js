const db = require('../config/database');

class ClassSession {
  static async create(batchId, mentorId, sessionDate, sessionTime, topic, description = null) {
    const result = await db.query(
      `INSERT INTO class_sessions 
       (batch_id, mentor_id, session_date, session_time, topic, description)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [batchId, mentorId, sessionDate, sessionTime, topic, description]
    );
    return result.rows[0];
  }

  static async findById(sessionId) {
    const result = await db.query(
      'SELECT * FROM class_sessions WHERE session_id = $1',
      [sessionId]
    );
    return result.rows[0];
  }

  static async postLiveLink(sessionId, liveLink) {
    const result = await db.query(
      `UPDATE class_sessions 
       SET live_link = $1, updated_at = CURRENT_TIMESTAMP
       WHERE session_id = $2
       RETURNING *`,
      [liveLink, sessionId]
    );
    return result.rows[0];
  }

  static async getByBatch(batchId) {
    const result = await db.query(
      `SELECT * FROM class_sessions 
       WHERE batch_id = $1 
       ORDER BY session_date ASC`,
      [batchId]
    );
    return result.rows;
  }

  static async getTodayByBatch(batchId) {
    const result = await db.query(
      `SELECT * FROM class_sessions 
       WHERE batch_id = $1 AND session_date = CURRENT_DATE`,
      [batchId]
    );
    return result.rows[0];
  }

  static async markComplete(sessionId) {
    const result = await db.query(
      `UPDATE class_sessions 
       SET is_completed = true, updated_at = CURRENT_TIMESTAMP
       WHERE session_id = $1
       RETURNING *`,
      [sessionId]
    );
    return result.rows[0];
  }
}

module.exports = ClassSession;