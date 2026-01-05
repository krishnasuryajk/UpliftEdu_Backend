const express = require('express');
const router = express.Router();
const PasswordResetController = require('../controllers/passwordResetController');

// Public routes (no authentication required)
router.post('/request', PasswordResetController.requestPasswordReset);
router.post('/reset', PasswordResetController.resetPassword);
router.get('/verify', PasswordResetController.verifyResetToken);

module.exports = router;