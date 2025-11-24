require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", // Adjust if frontend port differs
        methods: ["GET", "POST"]
    }
});

const onlineUsers = new Map(); // userId -> socketId

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join_chat', (userId) => {
        socket.join(userId);
        onlineUsers.set(userId, socket.id);
        console.log(`User ${userId} joined their room`);

        // Broadcast to everyone that this user is online
        io.emit('user_online', userId);

        // Send current online users to the new user
        socket.emit('get_online_users', Array.from(onlineUsers.keys()));
    });

    socket.on('send_message', async (data) => {
        const { senderId, receiverId, content, attachmentUrl, attachmentType } = data;
        try {
            const message = await prisma.message.create({
                data: {
                    senderId,
                    receiverId,
                    content: content || '', // Allow empty content if attachment exists
                    attachmentUrl,
                    attachmentType,
                },
                include: {
                    sender: { select: { id: true, name: true } },
                    receiver: { select: { id: true, name: true } }
                }
            });

            // Emit to receiver and sender (for real-time update)
            io.to(receiverId).emit('receive_message', message);
            io.to(senderId).emit('receive_message', message);
        } catch (error) {
            console.error('Error saving message:', error);
        }
    });

    socket.on('mark_messages_read', async (data) => {
        const { senderId, receiverId } = data;
        try {
            await prisma.message.updateMany({
                where: {
                    senderId: senderId,
                    receiverId: receiverId,
                    isRead: false,
                },
                data: {
                    isRead: true,
                },
            });
        } catch (error) {
            console.error('Error marking messages read:', error);
        }
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
        // Find userId by socketId and remove
        for (const [userId, socketId] of onlineUsers.entries()) {
            if (socketId === socket.id) {
                onlineUsers.delete(userId);
                io.emit('user_offline', userId);
                break;
            }
        }
    });
});

async function main() {
    try {
        await prisma.$connect();
        console.log('Connected to Database');
        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to connect to database', error);
        process.exit(1);
    }
}

main();
