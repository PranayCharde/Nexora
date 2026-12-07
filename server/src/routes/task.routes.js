import { Router } from 'express';
import EmployeeTask from '../models/EmployeeTask.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { emitToBusiness } from '../sockets/index.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

router.get('/', requirePermission('business:read'), async (req, res, next) => {
  try {
    const tasks = await EmployeeTask.find({ businessId: req.business._id })
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });
    res.json({ status: 'ok', data: { tasks } });
  } catch (err) {
    next(err);
  }
});

router.post('/', requirePermission('business:read'), async (req, res, next) => {
  try {
    const { title, description, priority, assignedTo, dueDate } = req.body;
    if (!title) throw new AppError('Task title is required.', 400);
    const task = await EmployeeTask.create({
      businessId: req.business._id,
      title,
      description: description || '',
      priority: priority || 'medium',
      assignedTo: assignedTo || null,
      dueDate: dueDate || null,
      createdBy: req.user._id,
    });
    emitToBusiness(req.business._id, 'task:updated', { task });
    res.status(201).json({ status: 'ok', data: { task } });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', requirePermission('business:read'), async (req, res, next) => {
  try {
    const task = await EmployeeTask.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) throw new AppError('Task not found.', 404);
    emitToBusiness(req.business._id, 'task:updated', { task });
    res.json({ status: 'ok', data: { task } });
  } catch (err) {
    next(err);
  }
});

export default router;

