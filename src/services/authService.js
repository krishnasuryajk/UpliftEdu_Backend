const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { generateAccessToken, generateRefreshToken, getTokenExpiration } = require('../config/jwt');
const { sendEmail } = require('../config/email');
const RefreshToken = require('../models/RefreshToken');
const logger = require('../config/logger');
const env = require('../config/env');

class AuthService {
  
  // Generate random password
  static generatePassword(length = 10) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  // Hash password
  static async hashPassword(password) {
    return await bcrypt.hash(password, 12);
  }

  // Compare password
  static async comparePassword(password, hash) {
    return await bcrypt.compare(password, hash);
  }

  // Create user account (for Sales to activate students)
  static async createUserAccount(email, role, profileData) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      // Generate random password
      const plainPassword = this.generatePassword();
      const passwordHash = await this.hashPassword(plainPassword);

      // Create user
      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, $3, $4)
         RETURNING user_id, email, role`,
        [email, passwordHash, role, true]
      );

      const user = userResult.rows[0];

      // Create profile based on role
      let profileId;
      if (role === 'student') {
        const profileResult = await client.query(
          `INSERT INTO students (user_id, full_name, phone)
           VALUES ($1, $2, $3)
           RETURNING student_id`,
          [user.user_id, profileData.full_name, profileData.phone]
        );
        profileId = profileResult.rows[0].student_id;
      }

      await client.query('COMMIT');

      // Send email with credentials
      await this.sendCredentialsEmail(email, plainPassword, role);

      return { user, profileId, temporaryPassword: plainPassword };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Send credentials email
  static async sendCredentialsEmail(email, password, role) {
    const loginUrl = `${process.env.FRONTEND_URL}/login`;
    
    const html = `
      <h2>Welcome to Education Management System</h2>
      <p>Your account has been created successfully!</p>
      <p><strong>Role:</strong> ${role.toUpperCase()}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Temporary Password:</strong> ${password}</p>
      <p>Please login and change your password immediately.</p>
      <p><a href="${loginUrl}">Click here to login</a></p>
      <br>
      <p>Best regards,<br>Education Management Team</p>
    `;

    await sendEmail(email, 'Your Login Credentials', html);
  }

  // Login
  static async login(email, password) {
    // Get user
    const result = await db.query(
      `SELECT u.user_id, u.email, u.password_hash, u.role, u.is_active
       FROM users u
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid credentials');
    }

    const user = result.rows[0];

    if (!user.is_active) {
      throw new Error('Account is not active. Please contact support.');
    }

    // Verify password
    const isValid = await this.comparePassword(password, user.password_hash);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    // Get profile data based on role
    let profile = null;
    let profileTable = '';
    let profileIdColumn = '';

    switch (user.role) {
      case 'student':
        profileTable = 'students';
        profileIdColumn = 'student_id';
        break;
      case 'mentor':
        profileTable = 'mentors';
        profileIdColumn = 'mentor_id';
        break;
      case 'sales':
        profileTable = 'sales_team';
        profileIdColumn = 'sales_id';
        break;
      case 'admin':
        profileTable = 'admins';
        profileIdColumn = 'admin_id';
        break;
    }

    if (profileTable) {
      const profileResult = await db.query(
        `SELECT * FROM ${profileTable} WHERE user_id = $1`,
        [user.user_id]
      );
      profile = profileResult.rows[0];
    }

    // Generate tokens
    const payload = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
      profileId: profile ? profile[profileIdColumn] : null
    };

    const accessToken = generateAccessToken(payload);
    const refreshTokenString = generateRefreshToken(payload);
    
    // Calculate expiration date for refresh token
    const expiresAt = getTokenExpiration(env.JWT_REFRESH_EXPIRE);
    
    // Store refresh token in database
    try {
      await RefreshToken.create(user.user_id, refreshTokenString, expiresAt);
    } catch (error) {
      logger.error('Failed to store refresh token', { 
        error: error.message, 
        userId: user.user_id 
      });
      // Continue even if token storage fails (non-critical)
    }

    // Log activity
    try {
      await db.query(
        `INSERT INTO activity_logs (user_id, action, details)
         VALUES ($1, $2, $3)`,
        [user.user_id, 'LOGIN', JSON.stringify({ email })]
      );
    } catch (error) {
      logger.warn('Failed to log activity', { error: error.message });
      // Non-critical, continue
    }

    // Get unread notification count for students
    let unreadNotificationCount = 0;
    if (user.role === 'student') {
      try {
        const Notification = require('../models/Notification');
        unreadNotificationCount = await Notification.getUnreadCount(user.user_id);
      } catch (error) {
        logger.warn('Error fetching notification count on login', { error: error.message, userId: user.user_id });
      }
    }

    return {
      accessToken,
      refreshToken: refreshTokenString,
      user: {
        userId: user.user_id,
        email: user.email,
        role: user.role,
        profile
      },
      ...(user.role === 'student' && { unread_notifications: unreadNotificationCount })
    };
  }

  // Refresh access token using refresh token
  static async refreshToken(refreshTokenString) {
    // Verify refresh token
    const { verifyRefreshToken } = require('../config/jwt');
    const decoded = verifyRefreshToken(refreshTokenString);
    
    if (!decoded) {
      throw new Error('Invalid or expired refresh token');
    }

    // Check if token exists in database and is valid
    const tokenRecord = await RefreshToken.findByToken(refreshTokenString);
    if (!tokenRecord) {
      throw new Error('Refresh token not found or revoked');
    }

    // Get user to ensure they still exist and are active
    const userResult = await db.query(
      `SELECT u.user_id, u.email, u.role, u.is_active
       FROM users u
       WHERE u.user_id = $1`,
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      throw new Error('Account is not active');
    }

    // Get profile data
    let profile = null;
    let profileTable = '';
    let profileIdColumn = '';

    switch (user.role) {
      case 'student':
        profileTable = 'students';
        profileIdColumn = 'student_id';
        break;
      case 'mentor':
        profileTable = 'mentors';
        profileIdColumn = 'mentor_id';
        break;
      case 'sales':
        profileTable = 'sales_team';
        profileIdColumn = 'sales_id';
        break;
      case 'admin':
        profileTable = 'admins';
        profileIdColumn = 'admin_id';
        break;
    }

    if (profileTable) {
      const profileResult = await db.query(
        `SELECT * FROM ${profileTable} WHERE user_id = $1`,
        [user.user_id]
      );
      profile = profileResult.rows[0];
    }

    // Generate new access token
    const payload = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
      profileId: profile ? profile[profileIdColumn] : null
    };

    const accessToken = generateAccessToken(payload);

    return {
      accessToken,
      user: {
        userId: user.user_id,
        email: user.email,
        role: user.role,
        profile
      }
    };
  }

  // Logout - revoke refresh token
  static async logout(refreshTokenString) {
    if (!refreshTokenString) {
      return true; // Already logged out
    }

    try {
      await RefreshToken.revoke(refreshTokenString);
      return true;
    } catch (error) {
      logger.error('Error revoking refresh token', { error: error.message });
      throw error;
    }
  }

  // Logout from all devices - revoke all tokens for user
  static async logoutAllDevices(userId) {
    try {
      await RefreshToken.revokeAllForUser(userId);
      return true;
    } catch (error) {
      logger.error('Error revoking all tokens', { error: error.message, userId });
      throw error;
    }
  }

  // Change password
  static async changePassword(userId, oldPassword, newPassword) {
    // Get current password hash
    const result = await db.query(
      'SELECT password_hash FROM users WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    // Verify old password
    const isValid = await this.comparePassword(oldPassword, result.rows[0].password_hash);
    if (!isValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const newPasswordHash = await this.hashPassword(newPassword);

    // Update password
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [newPasswordHash, userId]
    );

    // Revoke all refresh tokens for security (force re-login)
    try {
      await this.logoutAllDevices(userId);
    } catch (error) {
      logger.warn('Failed to revoke tokens after password change', { error: error.message });
      // Non-critical, continue
    }

    return true;
  }
}

module.exports = AuthService;
