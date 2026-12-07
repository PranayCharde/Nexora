import { Router } from 'express';
import crypto from 'crypto';
import Category from '../models/Category.model.js';
import Product from '../models/Product.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { generateProductCopy } from '../integrations/ai.adapter.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

const toSlug = (text) =>
  `${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${crypto
    .randomBytes(2)
    .toString('hex')}`;

// Categories
router.get('/categories', requirePermission('products:read'), async (req, res, next) => {
  try {
    const categories = await Category.find({ businessId: req.business._id }).sort({ name: 1 });
    res.json({ status: 'ok', data: { categories } });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', requirePermission('products:manage'), async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || name.trim().length < 2) throw new AppError('Category name is required.', 400);
    const category = await Category.create({
      businessId: req.business._id,
      name: name.trim(),
      slug: toSlug(name),
      description: description || '',
    });
    res.status(201).json({ status: 'ok', data: { category } });
  } catch (err) {
    next(err);
  }
});

// Products
router.get('/products', requirePermission('products:read'), async (req, res, next) => {
  try {
    const products = await Product.find({ businessId: req.business._id })
      .populate('categoryId', 'name')
      .sort({ createdAt: -1 });
    res.json({ status: 'ok', data: { products } });
  } catch (err) {
    next(err);
  }
});

router.post('/products', requirePermission('products:manage'), async (req, res, next) => {
  try {
    const { name, description, price, stock, sku, categoryId, isPublished } = req.body;
    if (!name || price == null) throw new AppError('Product name and price are required.', 400);

    const product = await Product.create({
      businessId: req.business._id,
      categoryId: categoryId || null,
      name: name.trim(),
      slug: toSlug(name),
      description: description || '',
      price: Number(price),
      stock: Number(stock || 0),
      sku: sku || '',
      isPublished: isPublished !== false,
    });
    res.status(201).json({ status: 'ok', data: { product } });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', requirePermission('products:manage'), async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!product) throw new AppError('Product not found.', 404);
    res.json({ status: 'ok', data: { product } });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', requirePermission('products:manage'), async (req, res, next) => {
  try {
    const deleted = await Product.findOneAndDelete({
      _id: req.params.id,
      businessId: req.business._id,
    });
    if (!deleted) throw new AppError('Product not found.', 404);
    res.json({ status: 'ok', message: 'Product deleted.' });
  } catch (err) {
    next(err);
  }
});

// AI Product Copy Helper (with ₹0 fallback)
router.post('/products/ai-copy', requirePermission('products:manage'), async (req, res, next) => {
  try {
    const { name, category, price } = req.body;
    if (!name) throw new AppError('Product name is required.', 400);
    const result = await generateProductCopy({
      name,
      category,
      price: price || 0,
      currency: req.business.currency,
    });
    res.json({ status: 'ok', data: result });
  } catch (err) {
    next(err);
  }
});

export default router;

