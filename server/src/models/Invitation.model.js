import mongoose from 'mongoose';
import { WORKSPACE_ROLES } from '../config/permissions.js';

const invitationSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    role: {
      type: String,
      enum: WORKSPACE_ROLES.filter((r) => r !== 'owner'),
      default: 'staff',
    },
    tokenHash: {
      type: String,
      required: true,
      select: false,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'revoked'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

invitationSchema.index({ businessId: 1, email: 1, status: 1 });

const Invitation = mongoose.model('Invitation', invitationSchema);
export default Invitation;

