const AuthService = require('../services/authService');

class AuthController {
  
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password are required'
        });
      }

      const result = await AuthService.login(email, password);

      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user.userId;

      if (!oldPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Old password and new password are required'
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 8 characters long'
        });
      }

      await AuthService.changePassword(userId, oldPassword, newPassword);

      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const { userId, role } = req.user;

      let profileTable = '';
      switch (role) {
        case 'student': profileTable = 'students'; break;
        case 'mentor': profileTable = 'mentors'; break;
        case 'sales': profileTable = 'sales_team'; break;
        case 'admin': profileTable = 'admins'; break;
      }

      const db = require('../config/database');
      const result = await db.query(
        `SELECT u.user_id, u.email, u.role, p.*
         FROM users u
         LEFT JOIN ${profileTable} p ON u.user_id = p.user_id
         WHERE u.user_id = $1`,
        [userId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AuthController;