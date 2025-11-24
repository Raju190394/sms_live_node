const request = require('supertest');
const app = require('../app');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

describe('Auth Endpoints', () => {
    beforeAll(async () => {
        // Clean up database
        await prisma.user.deleteMany();
    });

    afterAll(async () => {
        await prisma.$disconnect();
    });

    it('should signup a new user', async () => {
        const res = await request(app).post('/api/auth/signup').send({
            name: 'Test User',
            email: 'test@example.com',
            password: 'password123',
            role: 'STUDENT',
        });

        expect(res.statusCode).toEqual(201);
        expect(res.body).toHaveProperty('token');
    });

    it('should login the user', async () => {
        const res = await request(app).post('/api/auth/login').send({
            email: 'test@example.com',
            password: 'password123',
        });

        expect(res.statusCode).toEqual(200);
        expect(res.body).toHaveProperty('token');
    });
});
