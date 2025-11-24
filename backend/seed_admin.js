const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    // Check if admin already exists
    const existingAdmin = await prisma.user.findUnique({
        where: { email: 'admin@example.com' }
    });

    if (existingAdmin) {
        console.log('Admin user already exists');

        // Update password to ensure it's password123
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('password123', salt);

        await prisma.user.update({
            where: { email: 'admin@example.com' },
            data: {
                password: hashedPassword,
                role: 'ADMIN'
            }
        });

        console.log('Admin password reset to: password123');
    } else {
        // Create new admin
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('password123', salt);

        const admin = await prisma.user.create({
            data: {
                name: 'Admin User',
                email: 'admin@example.com',
                password: hashedPassword,
                role: 'ADMIN'
            }
        });

        console.log('Admin user created:', admin.email);
    }

    // List all users
    const users = await prisma.user.findMany({
        select: {
            id: true,
            name: true,
            email: true,
            role: true
        }
    });

    console.log('\nAll users in database:');
    console.table(users);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
