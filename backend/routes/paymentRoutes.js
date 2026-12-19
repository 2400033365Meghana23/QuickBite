import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  startDemoPayment,
  recordDemoPaymentResult,
} from '../controllers/paymentController.js';

const router = express.Router();

router.use(protect);
router.post('/orders/:orderId/demo', startDemoPayment);
router.post('/:paymentId/demo-result', recordDemoPaymentResult);

export default router;