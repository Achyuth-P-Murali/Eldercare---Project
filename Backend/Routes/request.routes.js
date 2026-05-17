const express = require('express');
const router = express.Router();
const {
  createRequest,
  getRequests,
  getRequestById,
  updateRequest,
  deleteRequest,
} = require('../controllers/request.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect); // All routes require authentication

router.post('/', authorize('elderly'), createRequest);
router.get('/', getRequests);
router.get('/:id', getRequestById);
router.put('/:id', authorize('elderly', 'volunteer', 'admin'), updateRequest);
router.delete('/:id', authorize('elderly', 'admin'), deleteRequest);

module.exports = router;
