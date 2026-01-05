const NotificationService = require('../services/notificationService');

class NotificationController {
  
  // Trigger class reminders manually (admin only)
  static async triggerClassReminders(req, res, next) {
    try {
      const result = await NotificationService.sendClassReminders();
      
      res.json({
        success: true,
        message: 'Class reminders sent',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  // Trigger mentor reminders
  static async triggerMentorReminders(req, res, next) {
    try {
      const result = await NotificationService.sendMentorReminders();
      
      res.json({
        success: true,
        message: 'Mentor reminders sent',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  // Trigger progress reports
  static async triggerProgressReports(req, res, next) {
    try {
      const result = await NotificationService.sendWeeklyProgressReports();
      
      res.json({
        success: true,
        message: 'Progress reports sent',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  // Trigger attendance warnings
  static async triggerAttendanceWarnings(req, res, next) {
    try {
      const result = await NotificationService.sendLowAttendanceWarnings();
      
      res.json({
        success: true,
        message: 'Attendance warnings sent',
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = NotificationController;