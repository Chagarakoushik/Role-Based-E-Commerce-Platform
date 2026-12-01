import express from 'express';
import {
  createRazorpayOrder,
  getAdminStats,
  getAllOrders,
  getMyOrders,
  getSellerOrders,
  updateOrderStatus,
  verifyPaymentAndCreateOrder,
} from '../controllers/orderController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.post('/create-razorpay-order', createRazorpayOrder);
router.post('/verify-payment', verifyPaymentAndCreateOrder);
router.get('/my-orders', getMyOrders);
router.get('/seller-orders', authorizeRoles('sales', 'admin'), getSellerOrders);
router.get('/stats', authorizeRoles('admin'), getAdminStats);
router.get('/', authorizeRoles('admin'), getAllOrders);
router.patch('/:id/status', authorizeRoles('admin'), updateOrderStatus);

export default router;
