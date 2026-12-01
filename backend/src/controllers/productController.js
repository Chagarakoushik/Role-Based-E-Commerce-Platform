import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import { deleteFromCloudinary, uploadBufferToCloudinary } from '../config/cloudinary.js';
import { AppError, asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assertProductOwnership = (product, user) => {
  if (user.role === 'admin') return;
  if (user.role === 'sales' && product.seller.toString() === user._id.toString()) return;
  throw new AppError('Forbidden: you can only modify or delete your own products.', 403);
};

export const getProducts = asyncHandler(async (req, res) => {
  const {
    keyword,
    search,
    category,
    minPrice,
    maxPrice,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};
  const queryText = (keyword || search || '').trim();
  if (queryText) {
    const regex = new RegExp(escapeRegex(queryText), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (minPrice !== undefined && minPrice !== '') {
    const parsedMin = Number(minPrice);
    if (!Number.isNaN(parsedMin)) {
      filter.price = { ...filter.price, $gte: parsedMin };
    }
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const parsedMax = Number(maxPrice);
    if (!Number.isNaN(parsedMax)) {
      filter.price = { ...filter.price, $lte: parsedMax };
    }
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name_asc: { name: 1 },
  };
  const sortOption = sortMap[sort] || sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('seller', 'name email role')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  });
});

export const getCategories = asyncHandler(async (_req, res) => {
  const dbCategories = await Product.distinct('category');
  const merged = Array.from(new Set([...PRODUCT_CATEGORIES, ...dbCategories])).sort();
  res.status(200).json({
    success: true,
    categories: merged,
  });
});

export const getMyProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ seller: req.user._id })
    .populate('seller', 'name email role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: products.length,
    products,
  });
});

export const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).populate('seller', 'name email role');
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  res.status(200).json({
    success: true,
    product,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, category, stock, imageUrl: providedImageUrl } = req.body;

  if (!name || !description || price === undefined || !category) {
    throw new AppError('Name, description, price, and category are required.', 400);
  }

  let imageUrl = providedImageUrl;
  let cloudinaryPublicId = '';

  if (req.file) {
    const uploadResult = await uploadBufferToCloudinary(req.file.buffer);
    imageUrl = uploadResult.secure_url;
    cloudinaryPublicId = uploadResult.public_id;
  }

  if (!imageUrl) {
    throw new AppError('Product image file is required.', 400);
  }

  const product = await Product.create({
    name,
    description,
    price: Number(price),
    category,
    stock: stock !== undefined ? Number(stock) : 10,
    imageUrl,
    cloudinaryPublicId,
    seller: req.user._id,
  });

  const populated = await product.populate('seller', 'name email role');

  res.status(201).json({
    success: true,
    product: populated,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  assertProductOwnership(product, req.user);

  const { name, description, price, category, stock } = req.body;
  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (category !== undefined) product.category = category;
  if (stock !== undefined) product.stock = Number(stock);

  if (req.file) {
    const oldPublicId = product.cloudinaryPublicId;
    const uploadResult = await uploadBufferToCloudinary(req.file.buffer);
    product.imageUrl = uploadResult.secure_url;
    product.cloudinaryPublicId = uploadResult.public_id;
    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }
  }

  await product.save();
  const populated = await product.populate('seller', 'name email role');

  res.status(200).json({
    success: true,
    product: populated,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  assertProductOwnership(product, req.user);

  if (product.cloudinaryPublicId) {
    await deleteFromCloudinary(product.cloudinaryPublicId);
  }

  await product.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully.',
  });
});
