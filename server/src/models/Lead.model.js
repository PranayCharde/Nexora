import mongoose from 'mongoose';

const leadSchema = new mongoose.Schema(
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
    source: {
      type: String,
      enum: ['website', 'whatsapp', 'instagram', 'facebook', 'referral', 'other'],
      default: 'website',
    },
    stage: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'],
      default: 'new',
    },
    estimatedValue: { type: Number, min: 0, default: 0 },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

leadSchema.index({ businessId: 1, stage: 1 });

export default mongoose.model('Lead', leadSchema);

