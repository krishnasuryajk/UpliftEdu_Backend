const db = require('../config/database');
const logger = require('../config/logger');

class Notification {
  /**
   * Create a new notification
   */
  static async create(userId, title, message, type = 'info', entityType = null, entityId = null) {
    try {
      const result = await db.query(
        `INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [userId, title, message, type, entityType, entityId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error creating notification', { error: error.message, userId, title });
      throw error;
    }
  }

  /**
   * Get all notifications for a user
   */
  static async findByUserId(userId, includeRead = false, limit = 50) {
    try {
      let query = `SELECT * FROM notifications WHERE user_id = $1`;
      const params = [userId];

      if (!includeRead) {
        query += ` AND is_read = false`;
      }

      query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
      params.push(limit);

      const result = await db.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Error finding notifications', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Get unread notification count
   */
  static async getUnreadCount(userId) {
    try {
      const result = await db.query(
        `SELECT COUNT(*) as count
         FROM notifications
         WHERE user_id = $1 AND is_read = false`,
        [userId]
      );
      return parseInt(result.rows[0].count);
    } catch (error) {
      logger.error('Error getting unread count', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId, userId) {
    try {
      const result = await db.query(
        `UPDATE notifications
         SET is_read = true, read_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE notification_id = $1 AND user_id = $2
         RETURNING *`,
        [notificationId, userId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error marking notification as read', { error: error.message, notificationId, userId });
      throw error;
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  static async markAllAsRead(userId) {
    try {
      const result = await db.query(
        `UPDATE notifications
         SET is_read = true, read_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $1 AND is_read = false
         RETURNING notification_id`,
        [userId]
      );
      return result.rowCount;
    } catch (error) {
      logger.error('Error marking all notifications as read', { error: error.message, userId });
      throw error;
    }
  }

  /**
   * Delete notification
   */
  static async delete(notificationId, userId) {
    try {
      const result = await db.query(
        `DELETE FROM notifications
         WHERE notification_id = $1 AND user_id = $2
         RETURNING *`,
        [notificationId, userId]
      );
      return result.rows[0];
    } catch (error) {
      logger.error('Error deleting notification', { error: error.message, notificationId, userId });
      throw error;
    }
  }

  /**
   * Create notifications for multiple users (bulk create)
   */
  static async createBulk(notifications) {
    try {
      if (notifications.length === 0) return [];

      const values = notifications.map((n, idx) => {
        const base = idx * 6;
        return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6})`;
      }).join(', ');

      const params = notifications.flatMap(n => [
        n.user_id,
        n.title,
        n.message,
        n.type || 'info',
        n.entity_type || null,
        n.entity_id || null
      ]);

      const result = await db.query(
        `INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id)
         VALUES ${values}
         RETURNING *`,
        params
      );
      return result.rows;
    } catch (error) {
      logger.error('Error creating bulk notifications', { error: error.message, count: notifications.length });
      throw error;
    }
  }
}

module.exports = Notification;

