const express = require('express');
const { getMessages, getUnreadCounts, getChatUsers } = require('../controllers/message.controller');
const { protect } = require('../middlewares/auth.middleware');

const upload = require('../middlewares/upload.middleware');

const router = express.Router();

router.post('/upload', protect, upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
    }
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.json({
        url: fileUrl,
        type: req.file.mimetype.startsWith('image/') ? 'IMAGE' : 'FILE',
        name: req.file.originalname
    });
});

router.get('/users', protect, getChatUsers);
router.get('/unread', protect, getUnreadCounts);
router.get('/:userId', protect, getMessages);

module.exports = router;
