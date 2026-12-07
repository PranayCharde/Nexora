import { Router } from 'express';
import Order from '../models/Order.model.js';
import Product from '../models/Product.model.js';
import Customer from '../models/Customer.model.js';
import Lead from '../models/Lead.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';

const router = Router();
router.use(protect, requireBusinessContext);

router.get('/overview', requirePermission('analytics:read'), async (req, res, next) => {
  try {
    const businessId = req.business._id;

    const [orders, productCount, lowStockProducts, customerCount, leadCount] =
      await Promise.all([
        Order.find({ businessId }).sort({ createdAt: 1 }),
        Product.countDocuments({ businessId }),
        Product.find({
          businessId,
          $expr: { $lte: ['$stock', '$lowStockThreshold'] },
        }).select('name stock lowStockThreshold'),
        Customer.countDocuments({ businessId }),
        Lead.countDocuments({ businessId }),
      ]);

    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);

    // Group revenue by date (YYYY-MM-DD) for Recharts
    const byDay = {};
    for (const o of orders) {
      const day = new Date(o.createdAt).toISOString().slice(0, 10);
      if (!byDay[day]) byDay[day] = { date: day, revenue: 0, orders: 0 };
      if (o.status !== 'cancelled') byDay[day].revenue += o.total;
      byDay[day].orders += 1;
    }

    res.json({
      status: 'ok',
      data: {
        kpis: {
          totalRevenue,
          totalOrders: orders.length,
          productCount,
          customerCount,
          leadCount,
          lowStockCount: lowStockProducts.length,
        },
        chartData: Object.values(byDay),
        lowStockProducts,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/orders.csv', requirePermission('analytics:read'), async (req, res, next) => {
  try {
    const orders = await Order.find({ businessId: req.business._id }).sort({ createdAt: -1 });
    const header = 'OrderNumber,Customer,Total,PaymentMethod,PaymentStatus,OrderStatus,CreatedAt\n';
    const rows = orders
      .map(
        (o) =>
          `"${o.orderNumber}","${(o.customerSnapshot?.name || '').replace(/"/g, '""')}",${o.total},"${o.paymentMethod}","${o.paymentStatus}","${o.status}","${o.createdAt.toISOString()}"`
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="nexora-orders.csv"');
    res.status(200).send(header + rows);
  } catch (err) {
    next(err);
  }
});

export default router;

