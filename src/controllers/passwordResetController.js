const db = require('../config/database');
const AuthService = require('../services/authService');
const EmailService = require('../services/emailService');
const crypto = require('crypto');

class PasswordResetController {
  
  // Request password reset
  static async requestPasswordReset(req, res, next) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email is required'
        });
      }

      // Check if user exists
      const userResult = await db.query(
        'SELECT user_id, email FROM users WHERE email = $1',
        [email]
      );

      if (userResult.rows.length === 0) {
        // Don't reveal if email exists or not (security)
        return res.json({
          success: true,
          message: 'If this email exists, you will receive a password reset link shortly.'
        });
      }

      const user = userResult.rows[0];

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      const expiresAt = new Date(Date.now() + 3600000); // 1 hour

      // Delete any existing tokens for this user
      await db.query(
        'DELETE FROM password_reset_tokens WHERE user_id = $1',
        [user.user_id]
      );

      // Save hashed token to database
      await db.query(
        `INSERT INTO password_reset_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)`,
        [user.user_id, hashedToken, expiresAt]
      );

      // Send email with reset link
      const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
      
      try {
        await EmailService.sendPasswordResetEmail(user.email, resetUrl);
      } catch (emailError) {
        console.error('Failed to send password reset email:', emailError);
      }

      res.json({
        success: true,
        message: 'If this email exists, you will receive a password reset link shortly.'
      });
    } catch (error) {
      next(error);
    }
  }

  // Reset password with token
  static async resetPassword(req, res, next) {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'Token and new password are required'
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 8 characters long'
        });
      }

      // Hash the token to match database
      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      // Find valid token
      const tokenResult = await db.query(
        `SELECT user_id, expires_at, used 
         FROM password_reset_tokens 
         WHERE token = $1 AND used = false`,
        [hashedToken]
      );

      if (tokenResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired reset token'
        });
      }

      const resetToken = tokenResult.rows[0];

      // Check if token expired
      if (new Date() > new Date(resetToken.expires_at)) {
        return res.status(400).json({
          success: false,
          message: 'Reset token has expired. Please request a new one.'
        });
      }

      // Hash new password
      const passwordHash = await AuthService.hashPassword(newPassword);

      // Update password
      await db.query(
        'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
        [passwordHash, resetToken.user_id]
      );

      // Mark token as used
      await db.query(
        'UPDATE password_reset_tokens SET used = true WHERE token = $1',
        [hashedToken]
      );

      // Log activity
      await db.query(
        `INSERT INTO activity_logs (user_id, action, details)
         VALUES ($1, $2, $3)`,
        [resetToken.user_id, 'PASSWORD_RESET', JSON.stringify({ method: 'reset_token' })]
      );

      res.json({
        success: true,
        message: 'Password reset successfully. You can now login with your new password.'
      });
    } catch (error) {
      next(error);
    }
  }

  // Verify reset token (check if valid before showing reset form)
  static async verifyResetToken(req, res, next) {
    try {
      const { token } = req.query;

      if (!token) {
        return res.status(400).json({
          success: false,
          message: 'Token is required'
        });
      }

      const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

      const tokenResult = await db.query(
        `SELECT user_id, expires_at, used 
         FROM password_reset_tokens 
         WHERE token = $1 AND used = false`,
        [hashedToken]
      );

      if (tokenResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid reset token'
        });
      }

      const resetToken = tokenResult.rows[0];

      if (new Date() > new Date(resetToken.expires_at)) {
        return res.status(400).json({
          success: false,
          message: 'Reset token has expired'
        });
      }

      res.json({
        success: true,
        message: 'Token is valid'
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = PasswordResetController;