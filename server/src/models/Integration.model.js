import mongoose from 'mongoose';

const integrationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    provider: {
      type: String,
      enum: ['whatsapp', 'meta', 'razorpay', 'stripe', 'openai', 'smtp'],
      required: true,
    },
    isEnabled: { type: Boolean, default: false },
    // Public / non-secret settings (e.g. phoneNumberId, pageId, keyId)
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Secrets stored server-side only (never returned in GET responses)
    secrets: { type: mongoose.Schema.Types.Mixed, default: {}, select: false },
    lastVerifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

integrationSchema.index({ businessId: 1, provider: 1 }, { unique: true });

export default mongoose.model('Integration', integrationSchema);

