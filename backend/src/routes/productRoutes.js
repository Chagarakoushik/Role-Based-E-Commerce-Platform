import express from 'express';
import {
  createProduct,
  deleteProduct,
  getCategories,
  getMyProducts,
  getProductById,
  getProducts,
  updateProduct,
} from '../controllers/productController.js';
import { authorizeRoles, protect } from '../middleware/authMiddleware.js';
import { uploadSingleImage } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/categories', getCategories);
router.get('/my-products', protect, authorizeRoles('admin', 'sales'), getMyProducts);
router.get('/:id', getProductById);

router.post('/', protect, authorizeRoles('admin', 'sales'), uploadSingleImage, createProduct);
router.put('/:id', protect, authorizeRoles('admin', 'sales'), uploadSingleImage, updateProduct);
router.delete('/:id', protect, authorizeRoles('admin', 'sales'), deleteProduct);

export default router;
