import { Router } from 'express';
import Integration from '../models/Integration.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

// Never returns `secrets` because `secrets` has `select: false` in Integration.model.js
router.get('/', requirePermission('business:read'), async (req, res, next) => {
  try {
    const integrations = await Integration.find({ businessId: req.business._id });
    res.json({ status: 'ok', data: { integrations } });
  } catch (err) {
    next(err);
  }
});

router.put('/:provider', requirePermission('business:update'), async (req, res, next) => {
  try {
    const allowed = ['whatsapp', 'meta', 'razorpay', 'stripe', 'openai', 'smtp'];
    if (!allowed.includes(req.params.provider)) {
      throw new AppError('Unsupported integration provider.', 400);
    }

    const { isEnabled, config, secrets } = req.body;
    const update = {
      ...(typeof isEnabled === 'boolean' && { isEnabled }),
      ...(config && { config }),
      ...(secrets && { secrets }),
      lastVerifiedAt: new Date(),
    };

    const integration = await Integration.findOneAndUpdate(
      { businessId: req.business._id, provider: req.params.provider },
      { $set: update },
      { upsert: true, new: true }
    );

    res.json({ status: 'ok', message: 'Integration saved.', data: { integration } });
  } catch (err) {
    next(err);
  }
});

export default router;

