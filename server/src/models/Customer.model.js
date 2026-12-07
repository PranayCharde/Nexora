import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    segment: {
      type: String,
      enum: ['regular', 'vip', 'wholesale', 'new'],
      default: 'new',
    },
    tags: { type: [String], default: [] },
    notes: { type: String, trim: true, default: '' },
    totalOrders: { type: Number, default: 0, min: 0 },
    totalSpent: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

customerSchema.index({ businessId: 1, email: 1 });

export default mongoose.model('Customer', customerSchema);

