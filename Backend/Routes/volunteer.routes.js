const express = require('express');
const router = express.Router();
const {
  getVolunteers,
  getMyProfile,
  updateAvailability,
  acceptRequest,
  rejectRequest,
  getMyRequests,
  getMatchesForRequest,
} = require('../controllers/volunteer.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/', authorize('admin'), getVolunteers);
router.get('/profile', authorize('volunteer'), getMyProfile);
router.get('/my-requests', authorize('volunteer'), getMyRequests);
router.get('/matches/:requestId', authorize('admin', 'elderly'), getMatchesForRequest);
router.put('/availability', authorize('volunteer'), updateAvailability);
router.post('/accept', authorize('volunteer'), acceptRequest);
router.post('/reject', authorize('volunteer'), rejectRequest);

module.exports = router;
