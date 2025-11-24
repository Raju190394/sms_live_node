const express = require('express');
const router = express.Router();
const {
    getAllStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent,
} = require('../controllers/student.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');
const { z } = require('zod');

const validate = (schema) => (req, res, next) => {
    try {
        schema.parse(req.body);
        next();
    } catch (err) {
        return res.status(400).json({ message: err.errors[0].message });
    }
};

const studentSchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    className: z.string().min(1),
    section: z.string().min(1),
    rollNo: z.string().min(1),
});

const updateStudentSchema = z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    className: z.string().min(1).optional(),
    section: z.string().min(1).optional(),
    rollNo: z.string().min(1).optional(),
});

router
    .route('/')
    .get(protect, authorize('ADMIN', 'STAFF'), getAllStudents)
    .post(protect, authorize('ADMIN', 'STAFF'), validate(studentSchema), createStudent);

router
    .route('/:id')
    .get(protect, authorize('ADMIN', 'STAFF'), getStudentById)
    .put(protect, authorize('ADMIN', 'STAFF'), validate(updateStudentSchema), updateStudent)
    .delete(protect, authorize('ADMIN', 'STAFF'), deleteStudent);

module.exports = router;
