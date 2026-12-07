import { Router } from 'express';
import User from '../models/User.model.js';
import Business from '../models/Business.model.js';
import Order from '../models/Order.model.js';
import { authorize, protect } from '../middleware/auth.middleware.js';

const router = Router();

// Strictly protected: only platform-level super_admin accounts
router.use(protect, authorize('super_admin'));

router.get('/overview', async (req, res, next) => {
  try {
    const [totalUsers, totalBusinesses, totalOrders, recentBusinesses] =
      await Promise.all([
        User.countDocuments(),
        Business.countDocuments(),
        Order.countDocuments(),
        Business.find().sort({ createdAt: -1 }).limit(10).select('name slug category subscription createdAt'),
      ]);

    res.json({
      status: 'ok',
      data: {
        stats: { totalUsers, totalBusinesses, totalOrders },
        recentBusinesses,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

