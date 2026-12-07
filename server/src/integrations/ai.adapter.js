/**
 * Optional AI Service Adapter.
 * Uses OpenAI API when OPENAI_API_KEY is configured; otherwise provides a
 * 100% free deterministic fallback so Nexora works at ₹0 cost.
 */
export async function generateProductCopy({ name, category, price, currency = 'INR' }) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Write a concise, high-converting 2-sentence e-commerce product description.',
          },
          {
            role: 'user',
            content: `Product: ${name}, Category: ${category || 'General'}, Price: ${currency} ${price}`,
          },
        ],
        max_tokens: 120,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return { text, provider: 'openai' };
    }
  }

  return {
    provider: 'fallback',
    text: `${name} is crafted for everyday reliability and great value${
      category ? ` in our ${category} collection` : ''
    }. Priced at ${currency} ${price}, it is ready for fast dispatch.`,
  };
}

export function classifyCustomerQuery(message = '') {
  const lower = message.toLowerCase();
  if (/(order|track|shipping|deliver|refund|cancel|nx-)/.test(lower)) return 'order_support';
  if (/(price|cost|discount|coupon|buy|stock|catalog)/.test(lower)) return 'sales_inquiry';
  if (/(broken|issue|error|help|problem|complaint)/.test(lower)) return 'technical_support';
  return 'general';
}

export async function generateBotReply({ businessName, messageText, intent, orderInfo }) {
  if (orderInfo) {
    return `Hi! Your order ${orderInfo.orderNumber} is currently "${orderInfo.status}" (Payment: ${orderInfo.paymentStatus}).${
      orderInfo.trackingNumber ? ` Tracking #: ${orderInfo.trackingNumber}` : ''
    }`;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `You are a helpful WhatsApp customer support assistant for "${businessName}". Keep replies under 2 sentences.`,
          },
          { role: 'user', content: messageText },
        ],
        max_tokens: 120,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim();
      if (text) return text;
    }
  }

  // ₹0 deterministic intent-based fallback
  switch (intent) {
    case 'order_support':
      return `Thanks for contacting ${businessName}! Please share your order number (e.g. NX-123456) and I will check its live status for you.`;
    case 'sales_inquiry':
      return `Hello from ${businessName}! Tell us which product you are looking for and our team will share pricing and availability right away.`;
    case 'technical_support':
      return `Sorry to hear you're having trouble. A ${businessName} support agent has received your message and will assist you shortly.`;
    default:
      return `Welcome to ${businessName}! How can we help you today? (You can ask about products, pricing, or share an order # like NX-123456.)`;
  }
}
