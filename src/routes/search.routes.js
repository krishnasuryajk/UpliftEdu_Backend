const express = require('express');
const router = express.Router();
const SearchController = require('../controllers/searchController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);

// Global search (admin only)
router.get('/global', roleMiddleware('admin'), SearchController.globalSearch);

// Advanced student search
router.get('/students', roleMiddleware('admin', 'sales'), SearchController.advancedStudentSearch);

module.exports = router;
