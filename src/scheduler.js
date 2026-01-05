    const cron = require('node-cron');
const NotificationService = require('./services/notificationService');

function initScheduler() {
  // Class reminders - 6 PM daily
  cron.schedule('0 18 * * *', async () => {
    console.log('🕐 Running: Class reminders');
    await NotificationService.sendClassReminders();
  });

  // Mentor reminders - 9 AM daily
  cron.schedule('0 9 * * *', async () => {
    console.log('🕐 Running: Mentor reminders');
    await NotificationService.sendMentorReminders();
  });

  // Weekly reports - Sunday 8 AM
  cron.schedule('0 8 * * 0', async () => {
    console.log('🕐 Running: Weekly reports');
    await NotificationService.sendWeeklyProgressReports();
  });

  // Attendance warnings - Monday 9 AM
  cron.schedule('0 9 * * 1', async () => {
    console.log('🕐 Running: Attendance warnings');
    await NotificationService.sendLowAttendanceWarnings();
  });

  console.log('⏰ Scheduler initialized');
}

module.exports = initScheduler;