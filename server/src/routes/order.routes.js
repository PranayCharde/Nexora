import { Router } from 'express';
import Order from '../models/Order.model.js';
import Product from '../models/Product.model.js';
import Customer from '../models/Customer.model.js';
import Coupon from '../models/Coupon.model.js';
import Payment from '../models/Payment.model.js';
import Notification from '../models/Notification.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { createPaymentIntent } from '../integrations/payment.adapter.js';
import { emitToBusiness } from '../sockets/index.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

router.get('/', requirePermission('orders:read'), async (req, res, next) => {
  try {
    const orders = await Order.find({ businessId: req.business._id }).sort({ createdAt: -1 });
    res.json({ status: 'ok', data: { orders } });
  } catch (err) {
    next(err);
  }
});

router.post('/', requirePermission('orders:manage'), async (req, res, next) => {
  try {
    const { customerName, customerEmail, customerPhone, items, paymentMethod, couponCode, shippingAddress } =
      req.body;

    if (!customerName || !Array.isArray(items) || items.length === 0) {
      throw new AppError('Customer name and at least one item are required.', 400);
    }

    let subtotal = 0;
    const resolvedItems = [];

    for (const item of items) {
      const product = await Product.findOne({
        _id: item.productId,
        businessId: req.business._id,
      });
      if (!product) throw new AppError(`Product not found: ${item.productId}`, 404);
      const qty = Math.max(1, Number(item.quantity || 1));
      if (product.stock < qty) {
        throw new AppError(`Insufficient stock for ${product.name}`, 400);
      }

      product.stock -= qty;
      await product.save();

      subtotal += product.price * qty;
      resolvedItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        quantity: qty,
      });
    }

    let discount = 0;
    if (couponCode) {
      const coupon = await Coupon.findOne({
        businessId: req.business._id,
        code: couponCode.toUpperCase(),
        isActive: true,
      });
      if (coupon && subtotal >= coupon.minOrderAmount) {
        discount =
          coupon.discountType === 'percent'
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : coupon.discountValue;
        coupon.usedCount += 1;
        await coupon.save();
      }
    }

    const total = Math.max(0, subtotal - discount);
    const orderNumber = `NX-${Date.now().toString().slice(-6)}`;

    // Upsert customer record for CRM continuity
    let customer = null;
    if (customerEmail) {
      customer = await Customer.findOneAndUpdate(
        { businessId: req.business._id, email: customerEmail.toLowerCase() },
        {
          $setOnInsert: {
            businessId: req.business._id,
            name: customerName,
            email: customerEmail.toLowerCase(),
            phone: customerPhone || '',
          },
          $inc: { totalOrders: 1, totalSpent: total },
        },
        { upsert: true, new: true }
      );
    }

    const order = await Order.create({
      businessId: req.business._id,
      orderNumber,
      customerId: customer?._id || null,
      customerSnapshot: {
        name: customerName,
        email: customerEmail || '',
        phone: customerPhone || '',
      },
      items: resolvedItems,
      subtotal,
      discount,
      total,
      couponCode: couponCode || '',
      paymentMethod: paymentMethod || 'cod',
      shippingAddress: shippingAddress || '',
    });

    const intent = await createPaymentIntent({
      provider: order.paymentMethod,
      amount: total,
      currency: req.business.currency,
      orderNumber,
    });

    await Payment.create({
      businessId: req.business._id,
      orderId: order._id,
      provider: order.paymentMethod,
      providerOrderId: intent.providerOrderId,
      amount: total,
      currency: req.business.currency,
    });

    const notification = await Notification.create({
      businessId: req.business._id,
      type: 'order',
      title: `New Order ${orderNumber}`,
      message: `${customerName} placed an order for ${req.business.currency} ${total}`,
      link: '/orders',
    });

    emitToBusiness(req.business._id, 'order:created', { order });
    emitToBusiness(req.business._id, 'notification:new', { notification });

    res.status(201).json({ status: 'ok', data: { order, paymentIntent: intent } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requirePermission('orders:manage'), async (req, res, next) => {
  try {
    const { status, paymentStatus, trackingNumber } = req.body;
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      {
        ...(status && { status }),
        ...(paymentStatus && { paymentStatus }),
        ...(trackingNumber !== undefined && { trackingNumber }),
      },
      { new: true, runValidators: true }
    );
    if (!order) throw new AppError('Order not found.', 404);

    emitToBusiness(req.business._id, 'order:updated', { order });
    res.json({ status: 'ok', data: { order } });
  } catch (err) {
    next(err);
  }
});

export default router;

