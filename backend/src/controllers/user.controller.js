const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const asyncHandler = require('express-async-handler');
const prisma = new PrismaClient();

const getAllUsers = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder || 'desc';
    const skip = (page - 1) * limit;

    const where = {};

    // RBAC: Staff can only see Students
    if (req.user.role === 'STAFF') {
        where.role = 'STUDENT';
    }

    // Search filter
    if (search) {
        where.OR = [
            { name: { contains: search } }, // Case-insensitive by default in some DBs, but Prisma depends on DB
            { email: { contains: search } },
        ];
    }

    const total = await prisma.user.count({ where });

    const users = await prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
        },
    });

    res.json({
        users,
        total,
        page,
        totalPages: Math.ceil(total / limit),
    });
});

const getUserById = asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: parseInt(req.params.id) },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
        },
    });

    if (user) {
        res.json(user);
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

const createUser = asyncHandler(async (req, res) => {
    let { name, email, password, role } = req.body;

    // If staff is creating a user, force role to STUDENT
    if (req.user.role === 'STAFF') {
        role = 'STUDENT';
    }

    const userExists = await prisma.user.findUnique({
        where: { email },
    });

    if (userExists) {
        res.status(400);
        throw new Error('User already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await prisma.user.create({
        data: {
            name,
            email,
            password: hashedPassword,
            role,
        },
    });

    if (user) {
        res.status(201).json({
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        });
    } else {
        res.status(400);
        throw new Error('Invalid user data');
    }
});

const updateUser = asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: parseInt(req.params.id) },
    });

    if (user) {
        // Staff can only update students
        if (req.user.role === 'STAFF' && user.role !== 'STUDENT') {
            res.status(403);
            throw new Error('Not authorized to update this user');
        }

        // Staff cannot change role to ADMIN or STAFF
        if (req.user.role === 'STAFF' && req.body.role && req.body.role !== 'STUDENT') {
            res.status(403);
            throw new Error('Not authorized to assign this role');
        }
        user.name = req.body.name || user.name;
        user.email = req.body.email || user.email;
        user.role = req.body.role || user.role;

        if (req.body.password) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(req.body.password, salt);
        }

        const updatedUser = await prisma.user.update({
            where: { id: parseInt(req.params.id) },
            data: {
                name: user.name,
                email: user.email,
                role: user.role,
                password: user.password,
            },
        });

        res.json({
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
        });
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

const updateUserProfile = asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: req.user.id },
    });

    if (user) {
        user.name = req.body.name || user.name;
        user.email = req.body.email || user.email;

        if (req.body.password) {
            const salt = await bcrypt.genSalt(10);
            user.password = await bcrypt.hash(req.body.password, salt);
        }

        const updatedUser = await prisma.user.update({
            where: { id: req.user.id },
            data: {
                name: user.name,
                email: user.email,
                password: user.password,
            },
        });

        res.json({
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            role: updatedUser.role,
        });
    } else {
        res.status(404);
        throw new Error('User not found');
    }
});

const deleteUser = asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
        where: { id: parseInt(req.params.id) },
    });

    if (user) {
        // Staff can only delete students
        if (req.user.role === 'STAFF' && user.role !== 'STUDENT') {
            res.status(403);
            throw new Error('Not authorized to delete this user');
        }
        await prisma.user.delete({
            where: { id: parseInt(req.params.id) },
        });
        res.json({ message: 'User removed' });
    } else {
        res.status(404);
        throw new Error('User not found');
    }

});

const getDashboardStats = asyncHandler(async (req, res) => {
    const totalUsers = await prisma.user.count();
    const activeStudents = await prisma.user.count({
        where: { role: 'STUDENT' },
    });
    const staffMembers = await prisma.user.count({
        where: { role: 'STAFF' },
    });

    res.json({
        totalUsers,
        activeStudents,
        staffMembers,
    });
});

module.exports = {
    getAllUsers,
    getUserById,
    createUser,
    updateUser,
    updateUserProfile,
    deleteUser,
    getDashboardStats,
};
