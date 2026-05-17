const express = require('express');
const router = express.Router();
const {
  getAllUsers,
  verifyVolunteer,
  getAllRequests,
  getLogs,
  getDashboardStats,
  toggleUserStatus,
} = require('../controllers/admin.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect, authorize('admin')); // All admin routes are protected

router.get('/stats', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/verify-volunteer', verifyVolunteer);
router.put('/users/:id/toggle', toggleUserStatus);
router.get('/requests', getAllRequests);
router.get('/logs', getLogs);

module.exports = router;
