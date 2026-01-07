const AuthService = require('../services/authService');
const { AuthenticationError } = require('../utils/errors');

class AuthController {
  
  static async login(req, res, next) {
    try {
      const { email, password } = req.body;

      const result = await AuthService.login(email, password);

      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      // Convert generic errors to AuthenticationError for security
      if (error.message === 'Invalid credentials' || error.message.includes('credentials')) {
        return next(new AuthenticationError('Invalid email or password'));
      }
      next(error);
    }
  }

  static async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;

      const result = await AuthService.refreshToken(refreshToken);

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: result
      });
    } catch (error) {
      if (error.message.includes('refresh token')) {
        return next(new AuthenticationError('Invalid or expired refresh token'));
      }
      next(error);
    }
  }

  static async logout(req, res, next) {
    try {
      const { refreshToken } = req.body;
      const userId = req.user?.userId;

      if (refreshToken) {
        await AuthService.logout(refreshToken);
      }

      res.json({
        success: true,
        message: 'Logout successful'
      });
    } catch (error) {
      next(error);
    }
  }

  static async logoutAll(req, res, next) {
    try {
      const userId = req.user.userId;

      await AuthService.logoutAllDevices(userId);

      res.json({
        success: true,
        message: 'Logged out from all devices successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req, res, next) {
    try {
      const { oldPassword, newPassword } = req.body;
      const userId = req.user.userId;

      await AuthService.changePassword(userId, oldPassword, newPassword);

      res.json({
        success: true,
        message: 'Password changed successfully. Please login again with your new password.'
      });
    } catch (error) {
      if (error.message.includes('incorrect')) {
        return next(new AuthenticationError('Current password is incorrect'));
      }
      next(error);
    }
  }

  static async getProfile(req, res, next) {
    try {
      const { userId, role } = req.user;

      // Whitelist of allowed table names to prevent SQL injection
      const allowedTables = {
        'student': 'students',
        'mentor': 'mentors',
        'sales': 'sales_team',
        'admin': 'admins'
      };

      const profileTable = allowedTables[role];
      
      if (!profileTable) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user role'
        });
      }

      const db = require('../config/database');
      // Use whitelisted table name - safe from SQL injection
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