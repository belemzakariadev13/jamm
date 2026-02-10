import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(60000);

describe('Applications summary (e2e)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  const testRecruiterEmail = 'e2e-app-summary@test.co';
  const testPassword = 'e2e-pass';

  let applicationId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    // Ensure company exists
    let company = await prisma.companies.findFirst();
    if (!company) company = await prisma.companies.create({ data: { name: 'E2E Co' } });

    // Create recruiter for this test
    let rec = await prisma.recruiters.findFirst({ where: { email: testRecruiterEmail } });
    if (!rec) rec = await prisma.recruiters.create({ data: { companyId: company.id, email: testRecruiterEmail, passwordHash: await bcrypt.hash(testPassword, 8), role: 'ADMIN' } });

    // Create a jobOffer for this recruiter
    let job = await prisma.jobOffers.findFirst({ where: { recruiterEmail: testRecruiterEmail } });
    if (!job) job = await prisma.jobOffers.create({ data: { companyId: company.id, createdById: rec.id, title: 'E2E Job', recruiterEmail: testRecruiterEmail, rawDescription: 'desc', status: 'OPEN' } });

    // Create a candidate + application with email body text to summarize
    const cand = await prisma.candidates.create({ data: { email: `e2e-cand-${Date.now()}@test.co`, firstName: 'E2E', lastName: 'Candidate' } });
    const appRec = await prisma.applications.create({ data: { candidateId: cand.id, jobOfferId: job.id, status: 'TO_REVIEW', emailBody: 'Je suis un ingénieur data avec 3 ans d\'expérience en ML et NLP, recherche stage.', cvFileUrl: null } });
    applicationId = appRec.id;
  });

  afterAll(async () => {
    // ensure applications are removed before candidates to avoid FK issues
    await prisma.applications.deleteMany({ where: { candidate: { email: { contains: 'e2e-cand-' } } } });
    await prisma.candidates.deleteMany({ where: { email: { contains: 'e2e-cand-' } } });
    await prisma.jobOffers.deleteMany({ where: { recruiterEmail: testRecruiterEmail } });
    const rec = await prisma.recruiters.findFirst({ where: { email: testRecruiterEmail } });
    if (rec) {
      await prisma.refreshTokens.deleteMany({ where: { recruiterId: rec.id } });
      await prisma.recruiters.deleteMany({ where: { id: rec.id } });
    }

    await app.close();
    await prisma.$disconnect();
  });

  it('should summarize application email body and persist summary', async () => {
    // login
    const login = await request(app.getHttpServer()).post('/api/auth/login').send({ email: testRecruiterEmail, password: testPassword }).expect(201);
    const token = login.body.accessToken;

    // call summary endpoint
    const res = await request(app.getHttpServer()).post(`/applications/${applicationId}/summary`).set('Authorization', `Bearer ${token}`).send({ source: 'email' }).expect(201 || 200);
    expect(res.body).toHaveProperty('summary');
    expect(typeof res.body.summary).toBe('string');
    expect(res.body.summary.length).toBeGreaterThan(5);

    // check persisted
    const appRec = await request(app.getHttpServer()).get(`/applications/${applicationId}`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(appRec.body.aiAnalysisReport).toBeDefined();
    expect(appRec.body.aiAnalysisReport.summary).toBeDefined();
  });
});
