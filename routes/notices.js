import express from 'express';
import Notice from '../models/Notice.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Upload Image/Document
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    
    res.json({ 
      url: req.file.path, // Cloudinary URL
      type: req.file.mimetype.startsWith('image') ? 'image' : 'scanned'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Advanced Filtering
router.get('/filter', authMiddleware, async (req, res) => {
  try {
    const { category, startDate, endDate, isPinned, organizationId, search } = req.query;
    let filter = {};
    if (category) filter.category = category;
    if (isPinned) filter.isPinned = isPinned === 'true';
    if (organizationId) filter.organizationId = organizationId;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    const notices = await Notice.find(filter)
      .populate('organizationId', 'name logo')
      .sort({ isPinned: -1, createdAt: -1 });
    res.json(notices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Analytics - Notice Stats (Naya Route)
router.get('/analytics/:noticeId', authMiddleware, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.noticeId)
      .populate('views.userId', 'name email');
    if (!notice) return res.status(404).json({ message: 'Notice not found' });
    
    const stats = {
      totalViews: notice.views.length,
      uniqueViewers: notice.views.length,
      viewsByDate: {},
      recentViewers: notice.views.slice(-10).map(v => ({
        user: v.userId?.name || 'Unknown User',
        viewedAt: v.viewedAt
      }))
    };
    notice.views.forEach(view => {
      const date = new Date(view.viewedAt).toLocaleDateString();
      stats.viewsByDate[date] = (stats.viewsByDate[date] || 0) + 1;
    });
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Organization Analytics (Naya Route)
router.get('/analytics/org/:orgId', authMiddleware, async (req, res) => {
  try {
    const notices = await Notice.find({ organizationId: req.params.orgId });
    const stats = {
      totalNotices: notices.length,
      totalViews: 0,
      byCategory: {},
      recentActivity: []
    };
    notices.forEach(notice => {
      stats.totalViews += notice.views.length;
      stats.byCategory[notice.category] = (stats.byCategory[notice.category] || 0) + 1;
      stats.recentActivity.push({
        title: notice.title,
        views: notice.views.length,
        createdAt: notice.createdAt
      });
    });
    stats.recentActivity.sort((a, b) => b.createdAt - a.createdAt);
    stats.recentActivity = stats.recentActivity.slice(0, 5);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Expiring Soon Notices
router.get('/expiring', authMiddleware, async (req, res) => {
  try {
    const now = new Date();
    const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const notices = await Notice.find({ expiryDate: { $gte: now, $lte: next7Days } })
      .populate('organizationId', 'name logo')
      .sort({ expiryDate: 1 });
    res.json(notices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create Notice with Media
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, category, mediaUrl, mediaType, organizationId, expiryDate, targetAudience, targetMembers } = req.body;
    const notice = new Notice({
      title, description, category, mediaUrl, mediaType, organizationId, expiryDate, targetAudience,
      targetMembers: targetAudience === 'specific' ? targetMembers : []
    });
    await notice.save();
    res.status(201).json(notice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get Notices by Organization
router.get('/org/:orgId', authMiddleware, async (req, res) => {
  try {
    const notices = await Notice.find({ organizationId: req.params.orgId })
      .populate('organizationId', 'name logo')
      .sort({ isPinned: -1, createdAt: -1 });
    res.json(notices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Track View
router.post('/:id/view', authMiddleware, async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) return res.status(404).json({ message: 'Notice not found' });
    const alreadyViewed = notice.views.some(v => v.userId.toString() === req.user.userId);
    if (!alreadyViewed) {
      notice.views.push({ userId: req.user.userId, viewedAt: new Date() });
      await notice.save();
    }
    res.json({ message: 'View tracked' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;


