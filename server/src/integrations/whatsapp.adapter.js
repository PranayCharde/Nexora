import crypto from 'crypto';

/**
 * Official Meta WhatsApp Business Cloud API Adapter.
 * Never uses unofficial browser scraping; requires official Meta Business
 * verification, approved templates, and a server-side access token in production.
 */
export function verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret) {
  if (!appSecret || !signatureHeader) return false;
  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

export async function sendWhatsAppMessage({ phoneNumberId, accessToken, to, body, templateName }) {
  if (!phoneNumberId || !accessToken) {
    // Honest simulation mode when business hasn't connected Meta credentials yet
    return {
      simulated: true,
      externalMessageId: `sim_wa_${Date.now()}`,
      status: 'sent',
      note: 'WhatsApp Cloud API credentials not configured; stored locally in inbox.',
    };
  }

  const endpoint = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
  const payload = templateName
    ? {
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: { name: templateName, language: { code: 'en' } },
      }
    : {
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body },
      };

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || 'WhatsApp Cloud API request failed');
  }

  return {
    simulated: false,
    externalMessageId: data.messages?.[0]?.id || '',
    status: 'sent',
  };
}

