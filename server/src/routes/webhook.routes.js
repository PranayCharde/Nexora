import { Router } from 'express';
import WebhookEvent from '../models/WebhookEvent.model.js';
import { verifyMetaWebhookSignature } from '../integrations/whatsapp.adapter.js';
import { processIncomingWhatsAppWebhook } from '../services/chatbot.service.js';

const router = Router();

/**
 * GET /api/v1/webhooks/whatsapp
 * Official Meta Webhook Verification Challenge.
 */
router.get('/whatsapp', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || 'nexora_verify_token';

  if (mode === 'subscribe' && token === expectedToken) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

/**
 * POST /api/v1/webhooks/whatsapp
 * Receives incoming WhatsApp Cloud API messages, verifies signature,
 * and triggers the multi-tenant chatbot auto-reply flow.
 */
router.post('/whatsapp', async (req, res, next) => {
  try {
    const signature = req.headers['x-hub-signature-256'];
    const appSecret = process.env.META_APP_SECRET || '';
    const rawBody = JSON.stringify(req.body || {});
    const signatureValid = appSecret
      ? verifyMetaWebhookSignature(rawBody, signature, appSecret)
      : false;

    const shouldProcess = signatureValid || !appSecret;

    await WebhookEvent.create({
      provider: 'whatsapp',
      payload: req.body,
      signatureValid,
      status: shouldProcess ? 'processed' : 'ignored',
      processedAt: new Date(),
    });

    if (shouldProcess) {
      await processIncomingWhatsAppWebhook(req.body);
    }

    res.sendStatus(200);
  } catch (err) {
    next(err);
  }
});

export default router;
