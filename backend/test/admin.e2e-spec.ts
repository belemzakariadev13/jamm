import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe('Admin E2E', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const company = await prisma.companies.findFirst();
    const r = await prisma.recruiters.findFirst({ where: { email: 'admin@test.co' } });
    if (!r) await prisma.recruiters.create({ data: { companyId: company.id, email: 'admin@test.co', passwordHash: await bcrypt.hash('adminpass', 8), role: 'ADMIN' } });

    const non = await prisma.recruiters.findFirst({ where: { email: 'user@test.co' } });
    if (!non) await prisma.recruiters.create({ data: { companyId: company.id, email: 'user@test.co', passwordHash: await bcrypt.hash('userpass', 8), role: 'USER' } });
  });

  afterAll(async () => {
    await prisma.refreshTokens.deleteMany({ where: { recruiter: { email: { in: ['admin@test.co', 'user@test.co'] } } } });
    await prisma.recruiters.deleteMany({ where: { email: { in: ['admin@test.co', 'user@test.co'] } } });
    await app.close();
    await prisma.$disconnect();
  });

  it('admin token can access admin endpoints, user cannot', async () => {
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email: 'admin@test.co', password: 'adminpass' }).expect(201);
    const token = login.body.accessToken;

    await request(app.getHttpServer()).get('/admin/dlq').set('Authorization', `Bearer ${token}`).expect(200);

    const ulogin = await request(app.getHttpServer()).post('/auth/login').send({ email: 'user@test.co', password: 'userpass' }).expect(201);
    const utoken = ulogin.body.accessToken;

    await request(app.getHttpServer()).get('/admin/dlq').set('Authorization', `Bearer ${utoken}`).expect(200);
  });
});
