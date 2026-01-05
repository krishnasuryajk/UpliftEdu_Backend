
// ==================== src/services/emailService.js (ENHANCED) ====================
const nodemailer = require('nodemailer');
const EmailTemplates = require('./emailTemplates');
const router = express.Router();
const PasswordResetController = require('../controllers/passwordResetController');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

class EmailService {

  static async sendEmail(to, subject, html) {
    try {
      const info = await transporter.sendMail({
        from: `"Education Platform" <${process.env.EMAIL_FROM}>`,
        to,
        subject,
        html
      });
      console.log('✅ Email sent:', info.messageId);
      return info;
    } catch (error) {
      console.error('❌ Email error:', error);
      throw error;
    }
  }

  static async sendLoginCredentials(name, email, password, role) {
    const loginUrl = `${process.env.FRONTEND_URL}/login`;
    const html = EmailTemplates.loginCredentials(name, email, password, role, loginUrl);
    await this.sendEmail(email, 'Your Login Credentials', html);
  }

  static async sendEnrollmentReceived(studentName, courseName, studentEmail) {
    const html = EmailTemplates.enrollmentReceived(studentName, courseName, studentEmail);
    await this.sendEmail(studentEmail, 'Enrollment Received - We\'ll Contact You Soon!', html);
  }

  static async sendEnrollmentConfirmed(studentName, courseName, batchName, startDate, studentEmail) {
    const html = EmailTemplates.enrollmentConfirmed(studentName, courseName, batchName, startDate);
    await this.sendEmail(studentEmail, '🎉 Enrollment Confirmed!', html);
  }

  static async sendClassReminder(studentName, studentEmail, topic, date, time) {
    const html = EmailTemplates.classReminder(studentName, topic, date, time);
    await this.sendEmail(studentEmail, `⏰ Class Today: ${topic}`, html);
  }

  static async sendPasswordResetEmail(email, resetUrl) {
    const html = EmailTemplates.passwordReset(resetUrl);
    await this.sendEmail(email, '🔐 Password Reset Request', html);
  }
  static async sendPasswordResetEmail(email, resetUrl) {
  const html = EmailTemplates.passwordReset(resetUrl);
  await this.sendEmail(email, '🔐 Password Reset Request', html);
}

}

module.exports = EmailService;
