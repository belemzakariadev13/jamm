import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe('Files access control', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const company = await prisma.companies.findFirst();
    const owner = await prisma.recruiters.findFirst({ where: { email: 'file-owner@test.co' } });
    if (!owner) await prisma.recruiters.create({ data: { companyId: company.id, email: 'file-owner@test.co', passwordHash: await bcrypt.hash('ownerpass', 8), role: 'USER' } });
    const other = await prisma.recruiters.findFirst({ where: { email: 'file-other@test.co' } });
    if (!other) await prisma.recruiters.create({ data: { companyId: company.id, email: 'file-other@test.co', passwordHash: await bcrypt.hash('otherpass', 8), role: 'USER' } });
    const admin = await prisma.recruiters.findFirst({ where: { email: 'file-admin@test.co' } });
    if (!admin) await prisma.recruiters.create({ data: { companyId: company.id, email: 'file-admin@test.co', passwordHash: await bcrypt.hash('adminpass', 8), role: 'ADMIN' } });

    // create jobOffer by owner and application pointing to a remote URL
    const ownerRecruiter = await prisma.recruiters.findUnique({ where: { email: 'file-owner@test.co' } });
    let job = await prisma.jobOffers.findFirst({ where: { recruiterEmail: 'file-owner@test.co' } });
    if (!job) job = await prisma.jobOffers.create({ data: { companyId: company.id, createdById: ownerRecruiter.id, title: 'J', recruiterEmail: 'file-owner@test.co', rawDescription: 'd', status: 'OPEN' } });
    let cand = await prisma.candidates.findFirst({ where: { email: 'file-cand@test.co' } });
    if (!cand) cand = await prisma.candidates.create({ data: { email: 'file-cand@test.co' } });
    await prisma.applications.create({ data: { jobOfferId: job.id, candidateId: cand.id, cvFileUrl: 'http://example.com/cv.pdf', status: 'TO_REVIEW' } });
  });

  afterAll(async () => {
    await prisma.analysisLogs.deleteMany();
    await prisma.applications.deleteMany({ where: { emailBody: null } });
    await prisma.jobOffers.deleteMany({ where: { recruiterEmail: 'file-owner@test.co' } });
    await prisma.candidates.deleteMany({ where: { email: 'file-cand@test.co' } });
    await prisma.refreshTokens.deleteMany({ where: { recruiter: { email: { in: ['file-owner@test.co', 'file-other@test.co', 'file-admin@test.co'] } } } });
    await prisma.recruiters.deleteMany({ where: { email: { in: ['file-owner@test.co', 'file-other@test.co', 'file-admin@test.co'] } } });
    await app.close();
    await prisma.$disconnect();
  });

  it('owner can access, others cannot, admin can', async () => {
    const job = (await prisma.jobOffers.findFirst({ where: { recruiterEmail: 'file-owner@test.co' } }))!;
    const appRec = (await prisma.applications.findFirst({ where: { jobOfferId: job.id } }))!;

    const ownerLogin = await request(app.getHttpServer()).post('/auth/login').send({ email: 'file-owner@test.co', password: 'ownerpass' }).expect(201);
    const ownerToken = ownerLogin.body.accessToken;

    const otherLogin = await request(app.getHttpServer()).post('/auth/login').send({ email: 'file-other@test.co', password: 'otherpass' }).expect(201);
    const otherToken = otherLogin.body.accessToken;

    const adminLogin = await request(app.getHttpServer()).post('/auth/login').send({ email: 'file-admin@test.co', password: 'adminpass' }).expect(201);
    const adminToken = adminLogin.body.accessToken;

    await request(app.getHttpServer()).get(`/files/${appRec.id}`).set('Authorization', `Bearer ${ownerToken}`).expect(404);
    await request(app.getHttpServer()).get(`/files/${appRec.id}`).set('Authorization', `Bearer ${adminToken}`).expect(404);
    await request(app.getHttpServer()).get(`/files/${appRec.id}`).set('Authorization', `Bearer ${otherToken}`).expect(403);
  });
});