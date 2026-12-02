import Transaction from '../models/Transaction.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

export const getTransactions = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (req.user.role === 'user') {
    filter.user = req.user._id;
  } else if (req.user.role === 'sales') {
    filter.sellers = req.user._id;
  }

  if (status && ['paid', 'failed'].includes(status)) {
    filter.status = status;
  }

  if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [{ razorpayPaymentId: regex }, { razorpayOrderId: regex }];
  }

  const transactions = await Transaction.find(filter)
    .populate('user', 'name email role')
    .populate({
      path: 'order',
      select: 'items status totalAmount createdAt',
    })
    .sort({ createdAt: -1 });

  const sellerId = req.user._id.toString();

  const formatted = transactions.map((tx) => {
    let displayAmount = tx.amount;
    let itemCount = tx.order?.items?.length || 0;

    if (req.user.role === 'sales' && tx.order?.items) {
      const sellerItems = tx.order.items.filter(
        (item) => item.seller?.toString() === sellerId
      );
      displayAmount = Number(
        sellerItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
      );
      itemCount = sellerItems.reduce((sum, item) => sum + item.quantity, 0);
    }

    return {
      _id: tx._id,
      user: tx.user,
      orderId: tx.order?._id || null,
      orderStatus: tx.order?.status || null,
      itemCount,
      razorpayOrderId: tx.razorpayOrderId,
      razorpayPaymentId: tx.razorpayPaymentId,
      amount: displayAmount,
      currency: tx.currency,
      paymentGateway: tx.paymentGateway,
      status: tx.status,
      failureReason: tx.failureReason,
      createdAt: tx.createdAt,
    };
  });

  const paidTransactions = formatted.filter((tx) => tx.status === 'paid');
  const failedTransactions = formatted.filter((tx) => tx.status === 'failed');
  const totalVolume = Number(
    paidTransactions.reduce((sum, tx) => sum + tx.amount, 0).toFixed(2)
  );

  res.status(200).json({
    success: true,
    summary: {
      totalCount: formatted.length,
      paidCount: paidTransactions.length,
      failedCount: failedTransactions.length,
      totalVolume,
    },
    transactions: formatted,
  });
});

export const recordFailedTransaction = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, amount, reason } = req.body;

  if (!razorpay_order_id) {
    throw new AppError('razorpay_order_id is required.', 400);
  }

  const transaction = await Transaction.create({
    user: req.user._id,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id || '',
    amount: Number(amount || 0),
    currency: 'INR',
    paymentGateway: 'Razorpay',
    status: 'failed',
    failureReason: reason || 'Payment failed or cancelled during checkout',
  });

  res.status(201).json({
    success: true,
    transaction,
  });
});
