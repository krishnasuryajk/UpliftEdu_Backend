class EmailTemplates {
  
  static loginCredentials(name, email, password, role, loginUrl) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .credentials { background: white; padding: 15px; margin: 20px 0; border-left: 4px solid #4CAF50; }
          .button { display: inline-block; padding: 12px 30px; background: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; padding: 20px; color: #777; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎓 Welcome to Our Platform!</h1>
          </div>
          <div class="content">
            <h2>Hello ${name},</h2>
            <p>Your account has been created successfully!</p>
            
            <div class="credentials">
              <h3>📧 Login Credentials</h3>
              <p><strong>Role:</strong> ${role.toUpperCase()}</p>
              <p><strong>Email:</strong> ${email}</p>
              <p><strong>Temporary Password:</strong> <code style="background:#eee;padding:5px;font-size:16px;">${password}</code></p>
            </div>
            
            <p>⚠️ <strong>Important:</strong> Please login and change your password immediately for security.</p>
            
            <div style="text-align: center;">
              <a href="${loginUrl}" class="button">Login Now →</a>
            </div>
          </div>
          <div class="footer">
            <p>This is an automated email. Please do not reply.</p>
            <p>© 2026 Education Management System</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static enrollmentReceived(studentName, courseName, studentEmail) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #2196F3; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .info-box { background: white; padding: 15px; margin: 20px 0; border-left: 4px solid #2196F3; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📝 Enrollment Received!</h1>
          </div>
          <div class="content">
            <h2>Hello ${studentName},</h2>
            <p>Thank you for your interest in <strong>${courseName}</strong>!</p>
            
            <div class="info-box">
              <h3>✅ What's Next?</h3>
              <ol>
                <li>Our sales team will review your enrollment</li>
                <li>You'll receive a call within 24-48 hours</li>
                <li>They'll discuss course details and payment options</li>
                <li>After payment, you'll receive login credentials</li>
              </ol>
            </div>
            
            <p>We're excited to have you join us! 🎉</p>
            
            <p>Questions? Reply to this email or call us at: <strong>+91-9876543210</strong></p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static enrollmentConfirmed(studentName, courseName, batchName, startDate) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #4CAF50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .info-box { background: white; padding: 15px; margin: 20px 0; border-left: 4px solid #4CAF50; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Enrollment Confirmed!</h1>
          </div>
          <div class="content">
            <h2>Congratulations ${studentName}!</h2>
            <p>Your payment has been confirmed and you're now enrolled in:</p>
            
            <div class="info-box">
              <h3>📚 Course Details</h3>
              <p><strong>Course:</strong> ${courseName}</p>
              <p><strong>Batch:</strong> ${batchName}</p>
              <p><strong>Start Date:</strong> ${new Date(startDate).toLocaleDateString()}</p>
            </div>
            
            <p>You will receive your login credentials in a separate email shortly.</p>
            <p>Get ready to start your learning journey! 🚀</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static classReminder(studentName, topic, date, time) {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #FF9800; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .reminder-box { background: white; padding: 20px; margin: 20px 0; border: 2px solid #FF9800; border-radius: 5px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>⏰ Class Reminder</h1>
          </div>
          <div class="content">
            <h2>Hello ${studentName},</h2>
            <p>This is a reminder about your upcoming class today!</p>
            
            <div class="reminder-box">
              <h3>📅 Today's Class</h3>
              <p><strong>Topic:</strong> ${topic}</p>
              <p><strong>Date:</strong> ${date}</p>
              <p><strong>Time:</strong> ${time}</p>
            </div>
            
            <p><strong>Important:</strong> Remember to submit your feedback before the class to access the live link!</p>
            
            <p>See you in class! 🎓</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  static passwordReset(resetUrl) {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #FF5722; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .button { display: inline-block; padding: 12px 30px; background: #FF5722; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .warning { background: #fff3cd; padding: 15px; border-left: 4px solid #ffc107; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #777; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔐 Password Reset Request</h1>
        </div>
        <div class="content">
          <h2>Reset Your Password</h2>
          <p>You requested to reset your password. Click the button below to create a new password:</p>
          
          <div style="text-align: center;">
            <a href="${resetUrl}" class="button">Reset Password →</a>
          </div>
          
          <p>Or copy this link to your browser:</p>
          <p style="word-break: break-all; background: #eee; padding: 10px; font-size: 12px;">${resetUrl}</p>
          
          <div class="warning">
            <strong>⚠️ Important:</strong>
            <ul>
              <li>This link expires in 1 hour</li>
              <li>If you didn't request this, please ignore this email</li>
              <li>Never share this link with anyone</li>
            </ul>
          </div>
          
          <p>Need help? Contact our support team.</p>
        </div>
        <div class="footer">
          <p>This is an automated email. Please do not reply.</p>
          <p>© 2026 Education Management System</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
}

module.exports = EmailTemplates;