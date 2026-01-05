const CONSTANTS = {
  ROLES: {
    ADMIN: 'admin',
    SALES: 'sales',
    MENTOR: 'mentor',
    STUDENT: 'student'
  },

  ENROLLMENT_STATUS: {
    PENDING: 'pending',
    CONTACTED: 'contacted',
    IN_PROCESS: 'in_process',
    PAYMENT_PENDING: 'payment_pending',
    CONFIRMED: 'confirmed',
    REJECTED: 'rejected'
  },

  PAYMENT_STATUS: {
    UNPAID: 'unpaid',
    PARTIAL: 'partial',
    PAID: 'paid',
    REFUNDED: 'refunded'
  },

  ATTENDANCE_THRESHOLD: {
    MINIMUM: 75, // Minimum attendance percentage required
    WARNING: 70,  // Send warning below this
    EXCELLENT: 90 // Excellent performance
  },

  PASSWORD_RESET: {
    TOKEN_EXPIRY: 3600000, // 1 hour in milliseconds
    TOKEN_LENGTH: 32
  },

  FILE_UPLOAD: {
    MAX_SIZE: 5242880, // 5MB in bytes
    ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'],
    ALLOWED_DOCUMENT_TYPES: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  },

  PAGINATION: {
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100
  },

  EMAIL_SCHEDULES: {
    CLASS_REMINDER: '6:00 PM', // Send reminders at 6 PM for next day
    WEEKLY_REPORT: 'Sunday 8:00 AM',
    ATTENDANCE_WARNING: 'Monday 9:00 AM'
  }
};

module.exports = CONSTANTS;