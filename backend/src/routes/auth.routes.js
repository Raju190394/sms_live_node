const express = require('express');
const { signup, login } = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { z } = require('zod');

const router = express.Router();

const signupSchema = z.object({
    body: z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
        role: z.enum(['ADMIN', 'STAFF', 'STUDENT']).optional(),
    }),
});

const loginSchema = z.object({
    body: z.object({
        email: z.string().email(),
        password: z.string(),
    }),
});

router.post('/signup', validate(signupSchema), signup);
router.post('/login', validate(loginSchema), login);

module.exports = router;
