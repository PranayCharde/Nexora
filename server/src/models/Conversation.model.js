import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null },
    channel: {
      type: String,
      enum: ['whatsapp', 'web', 'instagram', 'facebook'],
      default: 'web',
    },
    externalId: { type: String, trim: true, default: '' }, // e.g. WhatsApp phone number
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, trim: true, default: '' },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now },
    unreadCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
  },
  { timestamps: true }
);

conversationSchema.index({ businessId: 1, lastMessageAt: -1 });

export default mongoose.model('Conversation', conversationSchema);

