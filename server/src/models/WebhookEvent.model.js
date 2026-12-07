import mongoose from 'mongoose';

const webhookEventSchema = new mongoose.Schema(
  {
    provider: { type: String, required: true, index: true },
    eventId: { type: String, default: '' },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      default: null,
      index: true,
    },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    signatureValid: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['received', 'processed', 'failed', 'ignored'],
      default: 'received',
    },
    processedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('WebhookEvent', webhookEventSchema);

