const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
    const salt = await bcrypt.genSalt(10);
    const password = await bcrypt.hash('password123', salt);

    const users = [
        {
            name: 'Staff Member',
            email: 'staff@example.com',
            password,
            role: 'STAFF',
        },
        {
            name: 'Student One',
            email: 'student1@example.com',
            password,
            role: 'STUDENT',
        },
        {
            name: 'Student Two',
            email: 'student2@example.com',
            password,
            role: 'STUDENT',
        },
    ];

    for (const u of users) {
        const exists = await prisma.user.findUnique({ where: { email: u.email } });
        if (!exists) {
            await prisma.user.create({ data: u });
            console.log(`Created user: ${u.email}`);
        } else {
            console.log(`User already exists: ${u.email}`);
        }
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
