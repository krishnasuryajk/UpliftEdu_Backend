const express = require('express');
const router = express.Router();
const ProfileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../config/upload');

router.use(authMiddleware);
router.post('/upload-image', upload.single('profile_image'), ProfileController.uploadProfileImage);
router.put('/update', ProfileController.updateProfile);

module.exports = router;