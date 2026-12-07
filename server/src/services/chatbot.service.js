import Business from '../models/Business.model.js';
import Conversation from '../models/Conversation.model.js';
import Message from '../models/Message.model.js';
import Integration from '../models/Integration.model.js';
import Order from '../models/Order.model.js';
import Customer from '../models/Customer.model.js';
import Lead from '../models/Lead.model.js';
import { sendWhatsAppMessage } from '../integrations/whatsapp.adapter.js';
import { classifyCustomerQuery, generateBotReply } from '../integrations/ai.adapter.js';
import { emitToBusiness } from '../sockets/index.js';

/**
 * Handles an incoming customer message for a specific business, saves it to the
 * Inbox, emits Socket.IO events, and optionally sends an automated chatbot reply.
 */
export async function handleIncomingCustomerMessage({
  businessId,
  customerPhone,
  customerName,
  messageBody,
  channel = 'whatsapp',
  externalMessageId = '',
}) {
  const business = await Business.findById(businessId);
  if (!business) return null;

  let conversation = await Conversation.findOne({
    businessId,
    channel,
    customerPhone,
  });

  if (!conversation) {
    // Auto-sync incoming WhatsApp/Meta contact with CRM (Customer or Lead)
    let matchedCustomer = customerPhone
      ? await Customer.findOne({ businessId, phone: customerPhone })
      : null;

    if (!matchedCustomer && customerPhone) {
      const existingLead = await Lead.findOne({ businessId, phone: customerPhone });
      if (!existingLead) {
        await Lead.create({
          businessId,
          name: customerName || customerPhone || 'WhatsApp Lead',
          phone: customerPhone,
          source: ['whatsapp', 'instagram', 'facebook'].includes(channel) ? channel : 'whatsapp',
          stage: 'new',
          notes: `Auto-created from ${channel} conversation.`,
        });
      }
    }

    conversation = await Conversation.create({
      businessId,
      customerId: matchedCustomer?._id || null,
      channel,
      customerName: customerName || customerPhone || 'WhatsApp Customer',
      customerPhone,
      externalId: customerPhone,
    });
  }

  const incomingMsg = await Message.create({
    businessId,
    conversationId: conversation._id,
    senderType: 'customer',
    body: messageBody,
    channel,
    externalMessageId,
  });

  conversation.lastMessage = messageBody;
  conversation.lastMessageAt = new Date();
  conversation.unreadCount += 1;
  await conversation.save();

  const intent = classifyCustomerQuery(messageBody);
  emitToBusiness(businessId, 'message:new', {
    conversationId: conversation._id,
    message: incomingMsg,
    intent,
  });

  // Check if WhatsApp auto-reply chatbot is enabled for this business
  const waIntegration = await Integration.findOne({
    businessId,
    provider: 'whatsapp',
  }).select('+secrets');

  const autoReplyEnabled = waIntegration?.config?.autoReplyEnabled !== false;
  if (!autoReplyEnabled) {
    return { conversation, incomingMsg, botReply: null };
  }

  // Check for order number pattern like NX-123456 (strictly scoped to businessId)
  let orderInfo = null;
  const match = messageBody.match(/\bNX-\d{4,10}\b/i);
  if (match) {
    orderInfo = await Order.findOne({
      businessId,
      orderNumber: match[0].toUpperCase(),
    }).select('orderNumber status paymentStatus trackingNumber');
  }

  const replyText = await generateBotReply({
    businessName: business.name,
    messageText: messageBody,
    intent,
    orderInfo,
  });

  const sendRes = await sendWhatsAppMessage({
    phoneNumberId: waIntegration?.config?.phoneNumberId,
    accessToken: waIntegration?.secrets?.accessToken,
    to: customerPhone,
    body: replyText,
  });

  const botMsg = await Message.create({
    businessId,
    conversationId: conversation._id,
    senderType: 'system',
    body: replyText,
    channel,
    externalMessageId: sendRes.externalMessageId,
  });

  conversation.lastMessage = replyText;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  emitToBusiness(businessId, 'message:new', {
    conversationId: conversation._id,
    message: botMsg,
    intent,
  });

  return { conversation, incomingMsg, botMsg };
}

/**
 * Parses official Meta WhatsApp Cloud API webhook payloads and routes each
 * incoming text message to the matching business tenant.
 */
export async function processIncomingWhatsAppWebhook(payload) {
  const entries = payload?.entry || [];
  const results = [];

  for (const entry of entries) {
    for (const change of entry?.changes || []) {
      const value = change?.value;
      const phoneNumberId = value?.metadata?.phone_number_id;
      const messages = value?.messages || [];
      const contacts = value?.contacts || [];

      if (!phoneNumberId || messages.length === 0) continue;

      const integration = await Integration.findOne({
        provider: 'whatsapp',
        'config.phoneNumberId': phoneNumberId,
      });

      if (!integration) continue;

      for (const msg of messages) {
        if (msg.type !== 'text' || !msg.text?.body) continue;
        const contactName =
          contacts.find((c) => c.wa_id === msg.from)?.profile?.name || msg.from;

        const res = await handleIncomingCustomerMessage({
          businessId: integration.businessId,
          customerPhone: msg.from,
          customerName: contactName,
          messageBody: msg.text.body,
          channel: 'whatsapp',
          externalMessageId: msg.id || '',
        });
        results.push(res);
      }
    }
  }

  return results;
}

