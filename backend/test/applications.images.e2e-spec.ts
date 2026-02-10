import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe.skip('Applications images (e2e) (skipped - requires Cloudinary / image extraction)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  const testRecruiterEmail = 'e2e-app-images@test.co';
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

    // Create a candidate + application
    const cand = await prisma.candidates.create({ data: { email: `e2e-cand-${Date.now()}@test.co`, firstName: 'E2E', lastName: 'Candidate' } });
    const appRec = await prisma.applications.create({ data: { candidateId: cand.id, jobOfferId: job.id, status: 'TO_REVIEW', emailBody: 'e2e' } });
    applicationId = appRec.id;

    // Insert a cv image record
    await prisma.cvImages.create({ data: { applicationId, url: 'file://test.png', filename: 'test.png', width: 200, height: 200, isFace: true } });
  });

  afterAll(async () => {
    await prisma.cvImages.deleteMany({ where: { filename: 'test.png' } });

    // Delete applications for these candidates first to avoid FK constraint errors
    await prisma.applications.deleteMany({ where: { candidate: { email: { contains: 'e2e-cand-' } } } });
    await prisma.candidates.deleteMany({ where: { email: { contains: 'e2e-cand-' } } });
    await prisma.jobOffers.deleteMany({ where: { recruiterEmail: testRecruiterEmail } });

    // remove any refresh tokens for the test recruiter before deleting recruiter
    const rec = await prisma.recruiters.findFirst({ where: { email: testRecruiterEmail } });
    if (rec) {
      await prisma.refreshTokens.deleteMany({ where: { recruiterId: rec.id } });
      await prisma.recruiters.deleteMany({ where: { id: rec.id } });
    }

    await app.close();
    await prisma.$disconnect();
  });

  it('should return images for the application to the owner/admin', async () => {
    // login
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email: testRecruiterEmail, password: testPassword }).expect(201);
    const token = login.body.accessToken;

    const res = await request(app.getHttpServer()).get(`/applications/${applicationId}/images`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(Array.isArray(res.body)).toBeTruthy();
    expect(res.body.length).toBeGreaterThan(0);
    const found = res.body.find((i: any) => i.filename === 'test.png');
    expect(found).toBeDefined();
    expect(found.url).toContain('file://');
  });
});
