const asyncHandler = require('express-async-handler');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// @desc    Get messages between current user and another user
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
    const { userId } = req.params;
    const currentUserId = req.user.id;

    const messages = await prisma.message.findMany({
        where: {
            OR: [
                { senderId: currentUserId, receiverId: parseInt(userId) },
                { senderId: parseInt(userId), receiverId: currentUserId },
            ],
        },
        orderBy: {
            createdAt: 'asc',
        },
        include: {
            sender: {
                select: { id: true, name: true },
            },
            receiver: {
                select: { id: true, name: true },
            },
        },
    });

    // Mark messages as read if receiver is current user
    await prisma.message.updateMany({
        where: {
            senderId: parseInt(userId),
            receiverId: currentUserId,
            isRead: false,
        },
        data: {
            isRead: true,
        },
    });

    res.json(messages);
});

// @desc    Get unread message counts for current user
// @route   GET /api/messages/unread
// @access  Private
const getUnreadCounts = asyncHandler(async (req, res) => {
    const currentUserId = req.user.id;

    const unreadCounts = await prisma.message.groupBy({
        by: ['senderId'],
        where: {
            receiverId: currentUserId,
            isRead: false,
        },
        _count: {
            id: true,
        },
    });

    // Transform to object { senderId: count }
    const counts = unreadCounts.reduce((acc, curr) => {
        acc[curr.senderId] = curr._count.id;
        return acc;
    }, {});

    res.json(counts);
});

// @desc    Get all users for chat with last message time
// @route   GET /api/messages/users
// @access  Private
const getChatUsers = asyncHandler(async (req, res) => {
    const currentUserId = req.user.id;

    // 1. Get all users except current user
    const users = await prisma.user.findMany({
        where: {
            id: { not: currentUserId },
        },
        select: {
            id: true,
            name: true,
            role: true,
            student: {
                select: {
                    className: true,
                    section: true,
                    rollNo: true,
                }
            }
        }
    });

    // 2. Get all messages involving current user to find last message time
    const messages = await prisma.message.findMany({
        where: {
            OR: [
                { senderId: currentUserId },
                { receiverId: currentUserId }
            ]
        },
        orderBy: {
            createdAt: 'desc'
        },
        select: {
            senderId: true,
            receiverId: true,
            createdAt: true
        }
    });

    // 3. Create a map of userId -> lastMessageTime
    const lastMessageMap = {};
    messages.forEach(msg => {
        const otherId = msg.senderId === currentUserId ? msg.receiverId : msg.senderId;
        if (!lastMessageMap[otherId]) {
            lastMessageMap[otherId] = msg.createdAt;
        }
    });

    // 4. Format and sort users
    const formattedUsers = users.map(user => {
        let subtitle = user.role;
        if (user.role === 'STUDENT' && user.student) {
            subtitle = `${user.student.className} - ${user.student.section} (Roll: ${user.student.rollNo})`;
        }

        return {
            id: user.id,
            name: user.name,
            role: user.role,
            subtitle: subtitle,
            lastMessageTime: lastMessageMap[user.id] || new Date(0) // Default to epoch if no message
        };
    });

    // Sort by lastMessageTime desc, then by name asc
    formattedUsers.sort((a, b) => {
        const timeDiff = new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
        if (timeDiff !== 0) return timeDiff;
        return a.name.localeCompare(b.name);
    });

    res.json(formattedUsers);
});

module.exports = {
    getMessages,
    getUnreadCounts,
    getChatUsers,
};
