import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

const formatCartResponse = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: 'items.product',
    populate: { path: 'seller', select: 'name email' },
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }

  const validItems = (cart.items || []).filter((item) => item.product !== null);
  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((item) => ({
      product: item.product._id,
      quantity: item.quantity,
    }));
    await cart.save();
  }

  const totalItems = validItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = validItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return {
    items: validItems,
    totalItems,
    subtotal: Number(subtotal.toFixed(2)),
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await formatCartResponse(req.user._id);
  res.status(200).json({ success: true, ...cart });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = parseInt(quantity, 10);

  if (!productId || Number.isNaN(qty) || qty < 1) {
    throw new AppError('Valid productId and positive quantity are required.', 400);
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );
  const newQty =
    existingIndex > -1 ? cart.items[existingIndex].quantity + qty : qty;

  if (newQty > product.stock) {
    throw new AppError(`Only ${product.stock} unit(s) available in stock.`, 400);
  }

  if (existingIndex > -1) {
    cart.items[existingIndex].quantity = newQty;
  } else {
    cart.items.push({ product: product._id, quantity: newQty });
  }

  await cart.save();
  const formatted = await formatCartResponse(req.user._id);
  res.status(200).json({ success: true, ...formatted });
});

export const updateCartItemQuantity = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);

  if (Number.isNaN(qty)) {
    throw new AppError('Valid quantity is required.', 400);
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new AppError('Cart not found.', 404);
  }

  if (qty <= 0) {
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
  } else {
    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }
    if (qty > product.stock) {
      throw new AppError(`Only ${product.stock} unit(s) available in stock.`, 400);
    }
    const existingItem = cart.items.find(
      (item) => item.product.toString() === productId
    );
    if (!existingItem) {
      throw new AppError('Item not found in cart.', 404);
    }
    existingItem.quantity = qty;
  }

  await cart.save();
  const formatted = await formatCartResponse(req.user._id);
  res.status(200).json({ success: true, ...formatted });
});

export const removeFromCart = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (cart) {
    cart.items = cart.items.filter((item) => item.product.toString() !== productId);
    await cart.save();
  }

  const formatted = await formatCartResponse(req.user._id);
  res.status(200).json({ success: true, ...formatted });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { $set: { items: [] } },
    { upsert: true }
  );
  res.status(200).json({
    success: true,
    items: [],
    totalItems: 0,
    subtotal: 0,
  });
});
