import { Router } from 'express';
import Conversation from '../models/Conversation.model.js';
import Message from '../models/Message.model.js';
import Integration from '../models/Integration.model.js';
import { protect } from '../middleware/auth.middleware.js';
import { requireBusinessContext, requirePermission } from '../middleware/tenant.middleware.js';
import { sendWhatsAppMessage } from '../integrations/whatsapp.adapter.js';
import { classifyCustomerQuery } from '../integrations/ai.adapter.js';
import { handleIncomingCustomerMessage } from '../services/chatbot.service.js';
import { emitToBusiness } from '../sockets/index.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(protect, requireBusinessContext);

router.get('/conversations', requirePermission('crm:read'), async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ businessId: req.business._id }).sort({
      lastMessageAt: -1,
    });
    res.json({ status: 'ok', data: { conversations } });
  } catch (err) {
    next(err);
  }
});

router.post('/conversations', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const { customerName, customerPhone, channel } = req.body;
    if (!customerName) throw new AppError('Customer name is required.', 400);

    const conversation = await Conversation.create({
      businessId: req.business._id,
      customerName,
      customerPhone: customerPhone || '',
      externalId: customerPhone || '',
      channel: channel || 'whatsapp',
    });

    res.status(201).json({ status: 'ok', data: { conversation } });
  } catch (err) {
    next(err);
  }
});

router.get(
  '/conversations/:id/messages',
  requirePermission('crm:read'),
  async (req, res, next) => {
    try {
      const conversation = await Conversation.findOne({
        _id: req.params.id,
        businessId: req.business._id,
      });
      if (!conversation) throw new AppError('Conversation not found.', 404);

      const messages = await Message.find({
        businessId: req.business._id,
        conversationId: conversation._id,
      }).sort({ createdAt: 1 });

      res.json({ status: 'ok', data: { conversation, messages } });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/conversations/:id/messages',
  requirePermission('crm:manage'),
  async (req, res, next) => {
    try {
      const { body, senderType } = req.body;
      if (!body || !body.trim()) throw new AppError('Message body is required.', 400);

      const conversation = await Conversation.findOne({
        _id: req.params.id,
        businessId: req.business._id,
      });
      if (!conversation) throw new AppError('Conversation not found.', 404);

      let externalMessageId = '';
      if (conversation.channel === 'whatsapp' && senderType !== 'customer') {
        const waIntegration = await Integration.findOne({
          businessId: req.business._id,
          provider: 'whatsapp',
          isEnabled: true,
        }).select('+secrets');

        const sendRes = await sendWhatsAppMessage({
          phoneNumberId: waIntegration?.config?.phoneNumberId,
          accessToken: waIntegration?.secrets?.accessToken,
          to: conversation.customerPhone,
          body: body.trim(),
        });
        externalMessageId = sendRes.externalMessageId;
      }

      const message = await Message.create({
        businessId: req.business._id,
        conversationId: conversation._id,
        senderType: senderType === 'customer' ? 'customer' : 'agent',
        senderId: senderType === 'customer' ? null : req.user._id,
        body: body.trim(),
        channel: conversation.channel,
        externalMessageId,
      });

      conversation.lastMessage = body.trim();
      conversation.lastMessageAt = new Date();
      await conversation.save();

      emitToBusiness(req.business._id, 'message:new', {
        conversationId: conversation._id,
        message,
        intent: classifyCustomerQuery(body),
      });

      res.status(201).json({ status: 'ok', data: { message } });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/v1/inbox/simulate-whatsapp
 * Allows testing the WhatsApp auto-reply chatbot locally without Meta verification.
 */
router.post('/simulate-whatsapp', requirePermission('crm:manage'), async (req, res, next) => {
  try {
    const { customerName, customerPhone, messageBody } = req.body;
    if (!customerPhone || !messageBody) {
      throw new AppError('customerPhone and messageBody are required.', 400);
    }

    const result = await handleIncomingCustomerMessage({
      businessId: req.business._id,
      customerPhone,
      customerName: customerName || customerPhone,
      messageBody,
      channel: 'whatsapp',
    });

    res.status(201).json({ status: 'ok', data: result });
  } catch (err) {
    next(err);
  }
});

export default router;

