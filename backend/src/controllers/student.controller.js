const asyncHandler = require('express-async-handler');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const getAllStudents = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder || 'desc';
    const skip = (page - 1) * limit;

    const where = {};

    // Search filter
    if (search) {
        where.OR = [
            { name: { contains: search } },
            { email: { contains: search } },
            { className: { contains: search } },
            { rollNo: { contains: search } },
        ];
    }

    const total = await prisma.student.count({ where });

    const students = await prisma.student.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
    });

    res.json({
        students,
        total,
        page,
        totalPages: Math.ceil(total / limit),
    });
});

const getStudentById = asyncHandler(async (req, res) => {
    const student = await prisma.student.findUnique({
        where: { id: parseInt(req.params.id) },
    });

    if (student) {
        res.json(student);
    } else {
        res.status(404);
        throw new Error('Student not found');
    }
});

const createStudent = asyncHandler(async (req, res) => {
    const { name, email, password, className, section, rollNo } = req.body;

    const userExists = await prisma.user.findUnique({
        where: { email },
    });

    if (userExists) {
        res.status(400);
        throw new Error('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Transaction to create User and Student together
    const result = await prisma.$transaction(async (prisma) => {
        const user = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role: 'STUDENT',
            },
        });

        const student = await prisma.student.create({
            data: {
                userId: user.id,
                name,
                email,
                className,
                section,
                rollNo,
            },
        });

        return student;
    });

    if (result) {
        res.status(201).json(result);
    } else {
        res.status(400);
        throw new Error('Invalid student data');
    }
});

const updateStudent = asyncHandler(async (req, res) => {
    const student = await prisma.student.findUnique({
        where: { id: parseInt(req.params.id) },
        include: { user: true },
    });

    if (student) {
        const { name, email, className, section, rollNo, password } = req.body;

        await prisma.$transaction(async (prisma) => {
            // Update User details if changed
            const userData = {};
            if (name) userData.name = name;
            if (email) userData.email = email;
            if (password) {
                const salt = await bcrypt.genSalt(10);
                userData.password = await bcrypt.hash(password, salt);
            }

            if (Object.keys(userData).length > 0) {
                await prisma.user.update({
                    where: { id: student.userId },
                    data: userData,
                });
            }

            // Update Student details
            await prisma.student.update({
                where: { id: parseInt(req.params.id) },
                data: {
                    name: name || student.name,
                    email: email || student.email,
                    className: className || student.className,
                    section: section || student.section,
                    rollNo: rollNo || student.rollNo,
                },
            });
        });

        const updatedStudent = await prisma.student.findUnique({
            where: { id: parseInt(req.params.id) },
        });

        res.json(updatedStudent);
    } else {
        res.status(404);
        throw new Error('Student not found');
    }
});

const deleteStudent = asyncHandler(async (req, res) => {
    const student = await prisma.student.findUnique({
        where: { id: parseInt(req.params.id) },
    });

    if (student) {
        // Deleting the User will cascade delete the Student due to schema relation
        await prisma.user.delete({
            where: { id: student.userId },
        });
        res.json({ message: 'Student removed' });
    } else {
        res.status(404);
        throw new Error('Student not found');
    }
});

module.exports = {
    getAllStudents,
    getStudentById,
    createStudent,
    updateStudent,
    deleteStudent,
};
