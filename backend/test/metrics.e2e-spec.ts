import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

describe('Metrics E2E', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();

    // ensure an admin recruiter exists
    const prisma = require('@prisma/client').PrismaClient;
    const client = new prisma();
    const company = await client.companies.findFirst();
    const r = await client.recruiters.findFirst({ where: { email: 'metrics@test.co' } });
    if (!r) await client.recruiters.create({ data: { companyId: company.id, email: 'metrics@test.co', passwordHash: 'seed', role: 'ADMIN' } });
    await client.$disconnect();
  });

  afterAll(async () => {
    await app.close();
  });

  it('exposes /metrics (admin only)', async () => {
    // login as admin
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email: 'metrics@test.co', password: 'seed' }).expect(201);
    const token = login.body.accessToken;

    // unauthenticated should be 401
    await request(app.getHttpServer()).get('/metrics').expect(401);

    // with Bearer token (admin) should succeed
    const res = await request(app.getHttpServer()).get('/metrics').set('Authorization', `Bearer ${token}`).expect(200);
    expect(res.text).toContain('jobs_processed_total');
  });
});