const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth.middleware');

router.post('/login', AuthController.login);
router.use(authMiddleware);
router.post('/change-password', AuthController.changePassword);
router.get('/profile', AuthController.getProfile);

module.exports = router;