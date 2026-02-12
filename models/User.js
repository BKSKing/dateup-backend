import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { 
    type: String, 
    enum: ['user', 'organization'], 
    default: 'user' 
  },
  organizationId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Organization' 
  },
  pushSubscription: { type: Object }, // Push notifications ke liye add kiya gaya
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('User', userSchema);
