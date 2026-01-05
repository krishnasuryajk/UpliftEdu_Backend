const express = require('express');
const router = express.Router();
const PublicController = require('../controllers/publicController');

router.get('/courses', PublicController.getActiveCourses);
router.get('/courses/:course_id', PublicController.getCourseDetails);
router.post('/enroll', PublicController.submitEnrollment);

module.exports = router;