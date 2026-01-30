import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe('Admin Refresh Tokens E2E', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const company = await prisma.companies.findFirst();
    const admin = await prisma.recruiters.findFirst({ where: { email: 'tokens-admin@test.co' } });
    if (!admin) await prisma.recruiters.create({ data: { companyId: company.id, email: 'tokens-admin@test.co', passwordHash: await bcrypt.hash('adminpass', 8), role: 'ADMIN' } });
  });

  afterAll(async () => {
    await prisma.refreshTokens.deleteMany({ where: { recruiter: { email: 'tokens-admin@test.co' } } });
    await prisma.recruiters.deleteMany({ where: { email: 'tokens-admin@test.co' } });
    await app.close();
    await prisma.$disconnect();
  });

  it('admin can list and revoke tokens', async () => {
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email: 'tokens-admin@test.co', password: 'adminpass' }).expect(201);
    const token = login.body.accessToken;

    // call list
    const res = await request(app.getHttpServer()).get('/admin/refresh-tokens').set('Authorization', `Bearer ${token}`).expect(200);
    expect(Array.isArray(res.body)).toBe(true);

    // if there are tokens, try revoke first id
    if (res.body.length > 0) {
      const id = res.body[0].id;
      await request(app.getHttpServer()).post(`/admin/refresh-tokens/${id}/revoke`).set('Authorization', `Bearer ${token}`).expect(201);
    }
  });
});