const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { generateAccessToken, generateRefreshToken } = require('../config/jwt');
const { sendEmail } = require('../config/email');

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
    const refreshToken = generateRefreshToken(payload);

    // Log activity
    await db.query(
      `INSERT INTO activity_logs (user_id, action, details)
       VALUES ($1, $2, $3)`,
      [user.user_id, 'LOGIN', JSON.stringify({ email })]
    );

    return {
      accessToken,
      refreshToken,
      user: {
        userId: user.user_id,
        email: user.email,
        role: user.role,
        profile
      }
    };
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

    return true;
  }
}

module.exports = AuthService;
