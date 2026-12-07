import crypto from 'crypto';

/**
 * Verifies Razorpay payment signature on the backend using HMAC-SHA256.
 * Never trust frontend payment success callbacks without backend verification.
 */
export function verifyRazorpaySignature({ orderId, paymentId, signature, keySecret }) {
  if (!keySecret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function createPaymentIntent({ provider, amount, currency = 'INR', orderNumber }) {
  if (provider === 'cod') {
    return {
      provider: 'cod',
      providerOrderId: `cod_${orderNumber}`,
      status: 'created',
      instructions: 'Collect cash on delivery.',
    };
  }

  // Test/sandbox-ready order reference for Razorpay or Stripe
  return {
    provider,
    providerOrderId: `${provider}_order_${orderNumber}_${Date.now()}`,
    amount,
    currency,
    status: 'created',
  };
}

