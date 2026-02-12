import express from 'express';
import webpush from '../config/webpush.js';
import User from '../models/User.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Subscribe to Push
router.post('/subscribe', authMiddleware, async (req, res) => {
  try {
    const { subscription } = req.body;
    
    await User.findByIdAndUpdate(req.user.userId, {
      pushSubscription: subscription
    });
    
    res.json({ message: 'Subscribed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Send Push Notification
router.post('/send', authMiddleware, async (req, res) => {
  try {
    const { userIds, title, body, url } = req.body;
    
    const users = await User.find({ _id: { $in: userIds } });
    
    const notifications = users
      .filter(user => user.pushSubscription)
      .map(user => {
        const payload = JSON.stringify({ title, body, url });
        return webpush.sendNotification(user.pushSubscription, payload);
      });
    
    await Promise.all(notifications);
    
    res.json({ message: `Sent ${notifications.length} notifications` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;