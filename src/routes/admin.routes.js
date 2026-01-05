const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth.middleware');
const roleMiddleware = require('../middleware/role.middleware');

router.use(authMiddleware);
router.use(roleMiddleware('admin'));

router.post('/sales/create', AdminController.createSalesAccount);
router.post('/mentor/create', AdminController.createMentorAccount);
router.get('/sales', AdminController.getAllSalesMembers);
router.get('/mentors', AdminController.getAllMentors);
router.post('/assign-mentor', AdminController.assignMentorToBatch);
router.post('/courses', AdminController.createCourse);
router.get('/courses', AdminController.getAllCourses);
router.post('/batches', AdminController.createBatch);
router.get('/batches', AdminController.getAllBatches);

module.exports = router;