import Product from '../models/Product.js';
import Wishlist from '../models/Wishlist.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

const getPopulatedWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    populate: { path: 'seller', select: 'name email' },
  });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  const validProducts = (wishlist.products || []).filter(Boolean);
  if (validProducts.length !== wishlist.products.length) {
    wishlist.products = validProducts.map((p) => p._id);
    await wishlist.save();
  }
  return validProducts;
};

export const getWishlist = asyncHandler(async (req, res) => {
  const products = await getPopulatedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $addToSet: { products: product._id } },
    { upsert: true, new: true }
  );

  const products = await getPopulatedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  await Wishlist.findOneAndUpdate(
    { user: req.user._id },
    { $pull: { products: productId } },
    { new: true }
  );

  const products = await getPopulatedWishlist(req.user._id);
  res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
});
