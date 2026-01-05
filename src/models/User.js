const db = require('../config/database');

class User {
  static async findByEmail(email) {
    const result = await db.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async findById(userId) {
    const result = await db.query(
      'SELECT * FROM users WHERE user_id = $1',
      [userId]
    );
    return result.rows[0];
  }

  static async create(email, passwordHash, role, isActive = false) {
    const result = await db.query(
      `INSERT INTO users (email, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [email, passwordHash, role, isActive]
    );
    return result.rows[0];
  }

  static async updatePassword(userId, newPasswordHash) {
    const result = await db.query(
      `UPDATE users 
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2
       RETURNING *`,
      [newPasswordHash, userId]
    );
    return result.rows[0];
  }

  static async activate(userId) {
    const result = await db.query(
      `UPDATE users 
       SET is_active = true, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $1
       RETURNING *`,
      [userId]
    );
    return result.rows[0];
  }
}

module.exports = User;