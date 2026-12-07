import { Router } from 'express';
import Customer from '../models/Customer.model.js';
import Lead from '../models/Lead.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

// Customers
router.get('/customers', requirePermission('crm:read'), async (req, res, next) => {
  try {
    const customers = await Customer.find({ businessId: req.business._id }).sort({ createdAt: -1 });
    res.json({ status: 'ok', data: { customers } });
  } catch (err) {
    next(err);
  }
});

router.post('/customers', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const { name, email, phone, segment, notes } = req.body;
    if (!name) throw new AppError('Customer name is required.', 400);
    const customer = await Customer.create({
      businessId: req.business._id,
      name,
      email: email || '',
      phone: phone || '',
      segment: segment || 'new',
      notes: notes || '',
    });
    res.status(201).json({ status: 'ok', data: { customer } });
  } catch (err) {
    next(err);
  }
});

router.patch('/customers/:id', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const customer = await Customer.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!customer) throw new AppError('Customer not found.', 404);
    res.json({ status: 'ok', data: { customer } });
  } catch (err) {
    next(err);
  }
});

router.delete('/customers/:id', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const deleted = await Customer.findOneAndDelete({
      _id: req.params.id,
      businessId: req.business._id,
    });
    if (!deleted) throw new AppError('Customer not found.', 404);
    res.json({ status: 'ok', message: 'Customer deleted.' });
  } catch (err) {
    next(err);
  }
});

// Leads
router.get('/leads', requirePermission('crm:read'), async (req, res, next) => {
  try {
    const leads = await Lead.find({ businessId: req.business._id }).sort({ createdAt: -1 });
    res.json({ status: 'ok', data: { leads } });
  } catch (err) {
    next(err);
  }
});

router.post('/leads', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const { name, email, phone, source, stage, estimatedValue, followUpDate, notes } = req.body;
    if (!name) throw new AppError('Lead name is required.', 400);
    const lead = await Lead.create({
      businessId: req.business._id,
      name,
      email: email || '',
      phone: phone || '',
      source: source || 'website',
      stage: stage || 'new',
      estimatedValue: Number(estimatedValue || 0),
      followUpDate: followUpDate || null,
      notes: notes || '',
    });
    res.status(201).json({ status: 'ok', data: { lead } });
  } catch (err) {
    next(err);
  }
});

router.patch('/leads/:id', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const lead = await Lead.findOneAndUpdate(
      { _id: req.params.id, businessId: req.business._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!lead) throw new AppError('Lead not found.', 404);
    res.json({ status: 'ok', data: { lead } });
  } catch (err) {
    next(err);
  }
});

router.post('/leads/:id/convert', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, businessId: req.business._id });
    if (!lead) throw new AppError('Lead not found.', 404);

    const customer = await Customer.create({
      businessId: req.business._id,
      name: lead.name,
      email: lead.email || '',
      phone: lead.phone || '',
      segment: 'regular',
      notes: lead.notes || `Converted from ${lead.source} lead.`,
    });

    lead.stage = 'won';
    await lead.save();

    res.status(201).json({ status: 'ok', data: { customer, lead } });
  } catch (err) {
    next(err);
  }
});

router.delete('/leads/:id', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const deleted = await Lead.findOneAndDelete({
      _id: req.params.id,
      businessId: req.business._id,
    });
    if (!deleted) throw new AppError('Lead not found.', 404);
    res.json({ status: 'ok', message: 'Lead deleted.' });
  } catch (err) {
    next(err);
  }
});

export default router;
