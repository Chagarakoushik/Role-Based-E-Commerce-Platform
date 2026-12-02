import Cart from '../models/Cart.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import { getRazorpayClient, verifyRazorpaySignature } from '../config/razorpay.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

const loadValidatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart || !cart.items.length) {
    throw new AppError('Your cart is empty.', 400);
  }

  const validItems = cart.items.filter((item) => item.product !== null);
  if (!validItems.length) {
    throw new AppError('No available products found in your cart.', 400);
  }

  for (const item of validItems) {
    if (item.product.stock < item.quantity) {
      throw new AppError(
        `Insufficient stock for "${item.product.name}". Only ${item.product.stock} left.`,
        400
      );
    }
  }

  const totalAmount = Number(
    validItems
      .reduce((sum, item) => sum + item.product.price * item.quantity, 0)
      .toFixed(2)
  );

  return { cart, validItems, totalAmount };
};

export const createRazorpayOrder = asyncHandler(async (req, res) => {
  const { totalAmount } = await loadValidatedCart(req.user._id);
  const amountInPaise = Math.round(totalAmount * 100);

  if (amountInPaise < 100) {
    throw new AppError('Order total must be at least INR 1.00.', 400);
  }

  const { client, keyId } = getRazorpayClient();

  const razorpayOrder = await client.orders.create({
    amount: amountInPaise,
    currency: 'INR',
    receipt: `rcpt_${req.user._id.toString().slice(-6)}_${Date.now()}`,
  });

  res.status(201).json({
    success: true,
    order: razorpayOrder,
    keyId,
    totalAmount,
  });
});

export const verifyPaymentAndCreateOrder = asyncHandler(async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    shippingAddress,
  } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new AppError('Missing Razorpay payment verification parameters.', 400);
  }

  const requiredFields = ['fullName', 'phone', 'street', 'city', 'state', 'postalCode'];
  for (const field of requiredFields) {
    if (!shippingAddress || !String(shippingAddress[field] || '').trim()) {
      throw new AppError(`Shipping address field "${field}" is required.`, 400);
    }
  }

  const isSignatureValid = verifyRazorpaySignature(
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  );

  if (!isSignatureValid) {
    throw new AppError('Invalid payment signature. Payment verification failed.', 400);
  }

  const existingOrder = await Order.findOne({ razorpayPaymentId: razorpay_payment_id });
  if (existingOrder) {
    return res.status(200).json({
      success: true,
      order: existingOrder,
    });
  }

  const { cart, validItems, totalAmount } = await loadValidatedCart(req.user._id);

  const orderItems = validItems.map((item) => ({
    product: item.product._id,
    seller: item.product.seller,
    name: item.product.name,
    price: item.product.price,
    quantity: item.quantity,
    imageUrl: item.product.imageUrl,
  }));

  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    totalAmount,
    shippingAddress,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
    paymentStatus: 'paid',
    status: 'placed',
  });

  const uniqueSellers = Array.from(
    new Set(orderItems.map((item) => item.seller.toString()))
  );

  await Transaction.create({
    user: req.user._id,
    order: order._id,
    sellers: uniqueSellers,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    amount: totalAmount,
    currency: 'INR',
    paymentGateway: 'Razorpay',
    status: 'paid',
  });

  await Promise.all(
    validItems.map((item) =>
      Product.findByIdAndUpdate(item.product._id, {
        $inc: { stock: -item.quantity },
      })
    )
  );

  cart.items = [];
  await cart.save();

  res.status(201).json({
    success: true,
    order,
  });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: orders.length,
    orders,
  });
});

export const getSellerOrders = asyncHandler(async (req, res) => {
  const sellerId = req.user._id.toString();
  const orders = await Order.find({ 'items.seller': req.user._id })
    .populate('user', 'name email')
    .sort({ createdAt: -1 });

  const scopedOrders = orders.map((order) => {
    const sellerItems = order.items.filter(
      (item) => item.seller.toString() === sellerId
    );
    const sellerSubtotal = Number(
      sellerItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
    );
    return {
      _id: order._id,
      user: order.user,
      shippingAddress: order.shippingAddress,
      status: order.status,
      paymentStatus: order.paymentStatus,
      razorpayPaymentId: order.razorpayPaymentId,
      createdAt: order.createdAt,
      items: sellerItems,
      sellerSubtotal,
    };
  });

  res.status(200).json({
    success: true,
    count: scopedOrders.length,
    orders: scopedOrders,
  });
});

export const getAllOrders = asyncHandler(async (_req, res) => {
  const orders = await Order.find()
    .populate('user', 'name email role')
    .populate('items.seller', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: orders.length,
    orders,
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!status || !ORDER_STATUSES.includes(status)) {
    throw new AppError(`Invalid order status. Allowed: ${ORDER_STATUSES.join(', ')}`, 400);
  }

  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).populate('user', 'name email');

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  res.status(200).json({
    success: true,
    order,
  });
});

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [salesAgg, totalOrders, totalProducts, totalUsers, statusAgg, recentOrders] =
    await Promise.all([
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' }, paymentStatus: 'paid' } },
        { $group: { _id: null, totalSales: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments(),
      Product.countDocuments(),
      User.countDocuments(),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.find()
        .populate('user', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

  const totalSales = Number((salesAgg[0]?.totalSales || 0).toFixed(2));
  const ordersByStatus = statusAgg.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    stats: {
      totalSales,
      totalOrders,
      totalProducts,
      totalUsers,
      ordersByStatus,
      recentOrders,
    },
  });
});
