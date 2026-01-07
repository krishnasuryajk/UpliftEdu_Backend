const db = require('../config/database');
const logger = require('../config/logger');

class RefreshToken {
  /**
   * Create a new refresh token record
   */
  static async create(userId, token, expiresAt) {
    try {
      const result = await db.query(
        `INSERT INTO refresh_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [userId, token, expiresAt]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating refresh token', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Find a valid refresh token
   */
  static async findByToken(token) {
    try {
      const result = await db.query(
        `SELECT * FROM refresh_tokens 
         WHERE token = $1 
           AND expires_at > NOW() 
           AND revoked = false`,
        [token]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error finding refresh token', { error: error.message });
      throw error;
    }
  }

  /**
   * Revoke a refresh token
   */
  static async revoke(token) {
    try {
      await db.query(
        `UPDATE refresh_tokens 
         SET revoked = true, revoked_at = CURRENT_TIMESTAMP 
         WHERE token = $1`,
        [token]
      );
      return true;
    } catch (error) {
      logger.error('Error revoking refresh token', { error: error.message });
      throw error;
    }
  }

  /**
   * Revoke all refresh tokens for a user
   */
  static async revokeAllForUser(userId) {
    try {
      await db.query(
        `UPDATE refresh_tokens 
         SET revoked = true, revoked_at = CURRENT_TIMESTAMP 
         WHERE user_id = $1 AND revoked = false`,
        [userId]
      );
      return true;
    } catch (error) {
      logger.error('Error revoking all tokens for user', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Clean up expired tokens (for maintenance)
   */
  static async cleanupExpired() {
    try {
      const result = await db.query(
        `DELETE FROM refresh_tokens 
         WHERE expires_at < NOW() - INTERVAL '7 days'`
      );
      logger.info('Cleaned up expired refresh tokens', { count: result.rowCount });
      return result.rowCount;
    } catch (error) {
      logger.error('Error cleaning up expired tokens', { error: error.message });
      throw error;
    }
  }
}

module.exports = RefreshToken;

