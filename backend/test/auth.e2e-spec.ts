import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe('Auth E2E', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();

    // seed a recruiter with known password
    let company = await prisma.companies.findFirst({ where: { name: 'TestCo' } });
    if (!company) company = await prisma.companies.create({ data: { name: 'TestCo', domain: 'test.co' } });
    const recruiter = await prisma.recruiters.findFirst({ where: { email: 'auth@test.co' } });
    if (!recruiter) {
      await prisma.recruiters.create({ data: { companyId: company.id, email: 'auth@test.co', passwordHash: await bcrypt.hash('pass123', 8), role: 'ADMIN' } });
    }
  });

  afterAll(async () => {
    await prisma.refreshTokens.deleteMany({ where: { recruiter: { email: 'auth@test.co' } } });
    await prisma.recruiters.deleteMany({ where: { email: 'auth@test.co' } });
    await app.close();
    await prisma.$disconnect();
  });

  it('should login and return token and refresh token', async () => {
    const res = await request(app.getHttpServer()).post('/auth/login').send({ email: 'auth@test.co', password: 'pass123' }).expect(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();

    // Use refresh token to obtain a new access token
    const r = await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken: res.body.refreshToken }).expect(201);
    expect(r.body.accessToken).toBeDefined();
    expect(r.body.refreshToken).toBeDefined();
    expect(r.body.refreshToken).not.toEqual(res.body.refreshToken);

    // Revoke the new refresh token (logout)
    const revoke = await request(app.getHttpServer()).post('/auth/logout').send({ refreshToken: r.body.refreshToken }).expect(201);
    expect(revoke.body.revoked).toBe(true);

    // Attempt to refresh with revoked token should fail
    await request(app.getHttpServer()).post('/auth/refresh').send({ refreshToken: r.body.refreshToken }).expect(401);
  });
});