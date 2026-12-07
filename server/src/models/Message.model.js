import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    senderType: {
      type: String,
      enum: ['customer', 'agent', 'system'],
      required: true,
    },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    body: { type: String, required: true, trim: true },
    channel: {
      type: String,
      enum: ['whatsapp', 'web', 'instagram', 'facebook'],
      default: 'web',
    },
    externalMessageId: { type: String, default: '' },
    deliveryStatus: {
      type: String,
      enum: ['sent', 'delivered', 'read', 'failed'],
      default: 'sent',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Message', messageSchema);

