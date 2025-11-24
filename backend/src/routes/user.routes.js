const express = require('express');
const {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserProfile,
    deleteUser,
    getDashboardStats,
} = require('../controllers/user.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { z } = require('zod');

const router = express.Router();

const userSchema = z.object({
    body: z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(['ADMIN', 'STAFF', 'STUDENT']),
    }),
});

const updateUserSchema = z.object({
    body: z.object({
        name: z.string().min(2).optional(),
        email: z.string().email().optional(),
        password: z.string().min(6).optional(),
        role: z.enum(['ADMIN', 'STAFF', 'STUDENT']).optional(),
    }),
});

router
    .route('/')
    .get(protect, authorize('ADMIN', 'STAFF'), getAllUsers)
    .post(protect, authorize('ADMIN', 'STAFF'), validate(userSchema), createUser);

router.put('/profile', protect, updateUserProfile);
router.get('/stats', protect, getDashboardStats);

router
    .route('/:id')
    .get(protect, authorize('ADMIN', 'STAFF'), getUserById)
    .put(protect, authorize('ADMIN', 'STAFF'), validate(updateUserSchema), updateUser)
    .delete(protect, authorize('ADMIN', 'STAFF'), deleteUser);

module.exports = router;
