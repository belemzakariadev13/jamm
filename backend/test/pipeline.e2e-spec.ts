import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

jest.setTimeout(30000);

describe('Pipeline move persistence (e2e)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  const testRecruiterEmail = 'e2e-pipeline@test.co';
  const testPassword = 'e2e-pass';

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

    // Create stages for the job
    const s1 = await prisma.pipelineStage.create({ data: { jobOfferId: job.id, name: 'Src', position: 0 } });
    const s2 = await prisma.pipelineStage.create({ data: { jobOfferId: job.id, name: 'Dest', position: 1 } });

    // Create a candidate + application
    const cand = await prisma.candidates.create({ data: { email: `e2e-cand-${Date.now()}@test.co`, firstName: 'E2E', lastName: 'Candidate' } });
    const appRec = await prisma.applications.create({ data: { candidateId: cand.id, jobOfferId: job.id, status: 'TO_REVIEW', emailBody: 'e2e' } });

    // Create pipeline item in source stage
    await prisma.pipelineItem.create({ data: { applicationId: appRec.id, stageId: s1.id, position: 0 } });
  });

  afterAll(async () => {
    // Clean up test artifacts
    await prisma.pipelineEvent.deleteMany({ where: { byRecruiterId: { not: undefined } } });

    await prisma.pipelineItem.deleteMany();
    await prisma.pipelineStage.deleteMany({ where: { name: { in: ['Src', 'Dest'] } } });

    await prisma.applications.deleteMany({ where: { emailBody: 'e2e' } });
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

  it('should persist a move and create an event', async () => {
    // login
    const login = await request(app.getHttpServer()).post('/auth/login').send({ email: testRecruiterEmail, password: testPassword }).expect(201);
    const token = login.body.accessToken;

    // find job
    const jobs = await request(app.getHttpServer()).get('/jobs').set('Authorization', `Bearer ${token}`).expect(200);
    const jobId = jobs.body.find((j: any) => j.recruiterEmail === testRecruiterEmail).id;

    // get stages and items
    const stagesResp = await request(app.getHttpServer()).get(`/pipeline/jobs/${jobId}/stages`).set('Authorization', `Bearer ${token}`).expect(200);
    const stages = stagesResp.body;
    const src = stages.find((s: any) => s.name === 'Src');
    const dest = stages.find((s: any) => s.name === 'Dest');

    const itemsResp = await request(app.getHttpServer()).get(`/pipeline/jobs/${jobId}/items`).set('Authorization', `Bearer ${token}`).expect(200);
    const items = itemsResp.body;
    expect(items.length).toBeGreaterThan(0);
    const item = items[0];

    // Move item
    await request(app.getHttpServer()).post(`/pipeline/items/${item.id}/move`).set('Authorization', `Bearer ${token}`).send({ toStageId: dest.id, position: 0 }).expect(201);

    // Reload items and confirm the item is in dest
    const itemsAfter = await request(app.getHttpServer()).get(`/pipeline/jobs/${jobId}/items`).set('Authorization', `Bearer ${token}`).expect(200);
    const moved = itemsAfter.body.find((it: any) => it.id === item.id);
    expect(moved).toBeDefined();
    expect(moved.stageId).toEqual(dest.id);

    // Events
    const events = await request(app.getHttpServer()).get(`/pipeline/items/${item.id}/events`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(Array.isArray(events.body)).toBeTruthy();
    expect(events.body.length).toBeGreaterThan(0);
    const ev = events.body.find((e: any) => e.toStageId === dest.id && e.pipelineItemId === item.id);
    expect(ev).toBeDefined();
  });
});
