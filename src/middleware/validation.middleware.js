const { validationResult, body, param, query } = require('express-validator');
const { ValidationError } = require('../utils/errors');
const logger = require('../config/logger');

/**
 * Middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(err => ({
      field: err.param || err.msg,
      message: err.msg,
      value: err.value
    }));
    
    logger.warn('Validation error', {
      path: req.path,
      method: req.method,
      errors: errorMessages
    });
    
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errorMessages
    });
  }
  next();
};

/**
 * Validation rules for authentication
 */
const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 1 }).withMessage('Password cannot be empty'),
  handleValidationErrors
];

const validateChangePassword = [
  body('oldPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  handleValidationErrors
];

const validateRefreshToken = [
  body('refreshToken')
    .notEmpty().withMessage('Refresh token is required')
    .isString().withMessage('Refresh token must be a string'),
  handleValidationErrors
];

/**
 * Validation rules for enrollment
 */
const validateEnrollment = [
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Full name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('phone')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[0-9]{10}$/).withMessage('Phone number must be 10 digits'),
  body('course_id')
    .notEmpty().withMessage('Course ID is required')
    .isInt({ min: 1 }).withMessage('Course ID must be a valid integer'),
  body('date_of_birth')
    .optional()
    .isISO8601().withMessage('Date of birth must be a valid date'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Address must be less than 500 characters'),
  handleValidationErrors
];

/**
 * Validation for ID parameters
 */
const validateId = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID must be a positive integer')
    .toInt(),
  handleValidationErrors
];

/**
 * Validation for course_id parameter
 */
const validateCourseId = [
  param('course_id')
    .isInt({ min: 1 }).withMessage('Course ID must be a positive integer')
    .toInt(),
  handleValidationErrors
];

/**
 * Validation for pagination
 */
const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer')
    .toInt(),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
    .toInt(),
  handleValidationErrors
];

/**
 * Validation for enrollment status update
 */
const validateEnrollmentStatus = [
  body('enrollment_status')
    .notEmpty().withMessage('Enrollment status is required')
    .isIn(['pending', 'contacted', 'in_process', 'payment_pending', 'confirmed', 'rejected'])
    .withMessage('Invalid enrollment status'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Notes must be less than 1000 characters'),
  handleValidationErrors
];

/**
 * Validation for student activation
 */
const validateStudentActivation = [
  body('amount_paid')
    .notEmpty().withMessage('Amount paid is required')
    .isFloat({ min: 0 }).withMessage('Amount paid must be a positive number'),
  body('batch_id')
    .optional()
    .isInt({ min: 1 }).withMessage('Batch ID must be a positive integer'),
  handleValidationErrors
];

/**
 * Validation for creating chapter
 */
const validateCreateChapter = [
  body('chapter_number')
    .notEmpty().withMessage('Chapter number is required')
    .isInt({ min: 1 }).withMessage('Chapter number must be a positive integer'),
  body('chapter_title')
    .trim()
    .notEmpty().withMessage('Chapter title is required')
    .isLength({ min: 3, max: 255 }).withMessage('Chapter title must be between 3 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description must be less than 2000 characters'),
  body('duration_hours')
    .optional()
    .isFloat({ min: 0 }).withMessage('Duration hours must be a positive number'),
  body('order_sequence')
    .optional()
    .isInt({ min: 0 }).withMessage('Order sequence must be a non-negative integer'),
  handleValidationErrors
];

/**
 * Validation for updating chapter
 */
const validateUpdateChapter = [
  body('chapter_number')
    .optional()
    .isInt({ min: 1 }).withMessage('Chapter number must be a positive integer'),
  body('chapter_title')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 }).withMessage('Chapter title must be between 3 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description must be less than 2000 characters'),
  body('duration_hours')
    .optional()
    .isFloat({ min: 0 }).withMessage('Duration hours must be a positive number'),
  body('order_sequence')
    .optional()
    .isInt({ min: 0 }).withMessage('Order sequence must be a non-negative integer'),
  body('is_active')
    .optional()
    .isBoolean().withMessage('is_active must be a boolean'),
  handleValidationErrors
];

/**
 * Validation for reordering chapters
 */
const validateReorderChapters = [
  body('chapters')
    .isArray({ min: 1 }).withMessage('Chapters must be a non-empty array'),
  body('chapters.*.chapter_id')
    .isInt({ min: 1 }).withMessage('Chapter ID must be a positive integer'),
  body('chapters.*.order_sequence')
    .isInt({ min: 0 }).withMessage('Order sequence must be a non-negative integer'),
  handleValidationErrors
];

/**
 * Validation for creating class session
 */
const validateCreateSession = [
  body('session_date')
    .notEmpty().withMessage('Session date is required')
    .isISO8601().withMessage('Session date must be a valid date (YYYY-MM-DD)')
    .custom((value) => {
      const sessionDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (sessionDate < today) {
        throw new Error('Session date cannot be in the past');
      }
      return true;
    }),
  body('session_time')
    .notEmpty().withMessage('Session time is required')
    .matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/).withMessage('Session time must be in HH:MM:SS format'),
  body('topic')
    .trim()
    .notEmpty().withMessage('Topic is required')
    .isLength({ min: 3, max: 255 }).withMessage('Topic must be between 3 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Description must be less than 1000 characters'),
  body('live_link')
    .optional()
    .trim()
    .isURL().withMessage('Live link must be a valid URL'),
  handleValidationErrors
];

/**
 * Generic validation middleware factory
 */
const validate = (rules) => {
  return [
    ...rules,
    handleValidationErrors
  ];
};

module.exports = {
  handleValidationErrors,
  validateLogin,
  validateChangePassword,
  validateRefreshToken,
  validateEnrollment,
  validateId,
  validateCourseId,
  validatePagination,
  validateEnrollmentStatus,
  validateStudentActivation,
  validateCreateChapter,
  validateUpdateChapter,
  validateReorderChapters,
  validateCreateSession,
  validate
};

