const cron = require('node-cron');
const NotificationService = require('./services/notificationService');
const RefreshToken = require('./models/RefreshToken');
const logger = require('./config/logger');

function initScheduler() {
  // Class reminders - 6 PM daily
  cron.schedule('0 18 * * *', async () => {
    try {
      logger.info('🕐 Running: Class reminders');
      await NotificationService.sendClassReminders();
      logger.info('✅ Class reminders completed successfully');
    } catch (error) {
      logger.error('❌ Error in class reminders scheduler', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  // Mentor reminders - 9 AM daily
  cron.schedule('0 9 * * *', async () => {
    try {
      logger.info('🕐 Running: Mentor reminders');
      await NotificationService.sendMentorReminders();
      logger.info('✅ Mentor reminders completed successfully');
    } catch (error) {
      logger.error('❌ Error in mentor reminders scheduler', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  // Weekly reports - Sunday 8 AM
  cron.schedule('0 8 * * 0', async () => {
    try {
      logger.info('🕐 Running: Weekly reports');
      await NotificationService.sendWeeklyProgressReports();
      logger.info('✅ Weekly reports completed successfully');
    } catch (error) {
      logger.error('❌ Error in weekly reports scheduler', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  // Attendance warnings - Monday 9 AM
  cron.schedule('0 9 * * 1', async () => {
    try {
      logger.info('🕐 Running: Attendance warnings');
      await NotificationService.sendLowAttendanceWarnings();
      logger.info('✅ Attendance warnings completed successfully');
    } catch (error) {
      logger.error('❌ Error in attendance warnings scheduler', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  // Cleanup expired refresh tokens - Daily at 2 AM
  cron.schedule('0 2 * * *', async () => {
    try {
      logger.info('🕐 Running: Refresh token cleanup');
      await RefreshToken.cleanupExpired();
      logger.info('✅ Refresh token cleanup completed successfully');
    } catch (error) {
      logger.error('❌ Error in refresh token cleanup scheduler', {
        error: error.message,
        stack: error.stack
      });
    }
  });

  logger.info('⏰ Scheduler initialized');
}

module.exports = initScheduler;