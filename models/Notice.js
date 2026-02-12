import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  title: { type: String, required: true },
  description: { type: String },
  category: { 
    type: String, 
    enum: ['Fees', 'Official', 'Deadline', 'Event', 'General'], 
    required: true 
  },
  mediaType: { type: String, enum: ['text', 'image', 'scanned'], default: 'text' },
  mediaUrl: { type: String },
  expiryDate: { type: Date },
  targetAudience: { type: String, enum: ['all', 'premium', 'specific'], default: 'all' },
  targetMembers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  views: [{ userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, viewedAt: Date }],
  isPinned: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Notice', noticeSchema);