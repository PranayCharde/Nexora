import { Router } from 'express';
import Notification from '../models/Notification.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext } from '../middleware/tenant.middleware.js';

const router = Router();
router.use(protect, requireBusinessContext);

router.get('/', async (req, res, next) => {
  try {
    const notifications = await Notification.find({ businessId: req.business._id })
      .sort({ createdAt: -1 })
      .limit(30);
    res.json({ status: 'ok', data: { notifications } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      { isRead: true },
      { new: true }
    );
    res.json({ status: 'ok', data: { notification } });
  } catch (err) {
    next(err);
  }
});

export default router;

