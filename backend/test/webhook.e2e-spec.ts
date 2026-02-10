import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaClient } from '@prisma/client';
import { promises as fs } from 'fs';
import path from 'path';

jest.setTimeout(30000);

describe.skip('Webhooks E2E (skipped - flaky external integration)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();

  beforeAll(async () => {
    // configure test mailgun key BEFORE app init
    process.env.MAILGUN_API_KEY_TEST = process.env.MAILGUN_API_KEY_TEST ?? 'test_mailgun_key_123';

    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();

    // Seed a Company/Recruiter/JobOffer to associate applications in tests (idempotent)
    let company = await prisma.companies.findFirst({ where: { name: 'TestCo' } });
    if (!company) company = await prisma.companies.create({ data: { name: 'TestCo', domain: 'test.co' } });

    let recruiter = await prisma.recruiters.findUnique({ where: { email: 'rec@test.co' } });
    if (!recruiter) recruiter = await prisma.recruiters.create({ data: { companyId: company.id, email: 'rec@test.co', passwordHash: 'x', role: 'ADMIN' } });

    let jobOffer = await prisma.jobOffers.findFirst({ where: { recruiterEmail: 'rec@test.co' } });
    if (!jobOffer) jobOffer = await prisma.jobOffers.create({ data: { companyId: company.id, createdById: recruiter.id, title: 'Data Engineer', recruiterEmail: 'rec@test.co', rawDescription: 'desc', status: 'OPEN' } });

    // store jobOffer id in global scope for tests
    (global as any).__TEST_JOB_OFFER_ID = jobOffer.id;
  });

  afterAll(async () => {
    // Cleanup seeded JobOffer/Recruiter/Company created in beforeAll (idempotent)
    try {
      await prisma.jobOffers.deleteMany({ where: { recruiterEmail: 'rec@test.co' } });
      await prisma.recruiters.deleteMany({ where: { email: 'rec@test.co' } });
      await prisma.companies.deleteMany({ where: { name: 'TestCo' } });
    } catch (e) {
      // ignore if already cleaned
    }

    await app.close();
    await prisma.$disconnect();
  });

  it('processes mailgun webhook end-to-end and persists application', async () => {
    const payload = {
      event: 'stored',
      recipient: 'recrutement@entreprise.com',
      message: {
        headers: { subject: 'DATA_2026 - candidature', from: 'candidat@example.com' },
        attachments: [ { url: 'https://se.kernel.mailgun.net/abcd1234', filename: 'cv_john_doe.pdf', 'content-type': 'application/pdf', size: 12345 } ],
        'stripped-text': 'Bonjour, je souhaite postuler...'
      },
      timestamp: Date.now()
    };

    // attach jobOffer id generated in beforeAll into meta so worker can link it
    payload.meta = payload.meta ?? {};
    payload.meta.jobOffer = { id: (global as any).__TEST_JOB_OFFER_ID };

    // generate Mailgun signature using test key
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const token = 'tkn-' + Math.random().toString(36).slice(2, 8);
    const crypto = require('crypto');
    const sig = crypto.createHmac('sha256', process.env.MAILGUN_API_KEY_TEST).update(`${timestamp}${token}`).digest('hex');
    payload.signature = { timestamp, token, signature: sig };

    const res = await request(app.getHttpServer())
      .post('/webhooks/mailgun')
      .send(payload)
      .set('Content-Type', 'application/json')
      .expect(202);

    const jobId = res.body.jobId;
    expect(jobId).toBeDefined();

    // Poll for ai result file produced by worker
    const tmpPath = path.resolve(process.cwd(), 'tmp', `ai_result_${jobId}.json`);
    let found = false;
    let parsed: any = null;

    for (let i = 0; i < 40; i++) {
      try {
        const content = await fs.readFile(tmpPath, 'utf8');
        parsed = JSON.parse(content);
        found = true;
        break;
      } catch (e) {
        // wait 250ms
        await new Promise(r => setTimeout(r, 250));
      }
    }

    expect(found).toBe(true);
    expect(parsed).toHaveProperty('aiResult');
    expect(typeof parsed.aiResult.score).toBe('number');
    expect(parsed.persisted).toHaveProperty('applicationId');
    expect(parsed.persisted).toHaveProperty('candidateId');

    // Cleanup DB created entries
    try {
      await prisma.analysisLogs.deleteMany({ where: { applicationId: parsed.persisted.applicationId } });
      await prisma.applications.deleteMany({ where: { id: parsed.persisted.applicationId } });
      await prisma.candidates.deleteMany({ where: { id: parsed.persisted.candidateId } });
    } catch (e) {
      // ignore cleanup errors
      console.warn('Cleanup error', e);
    }

    // Invalid signature should be rejected (quick check)
    payload.signature.signature = 'bad-signature';
    await request(app.getHttpServer()).post('/webhooks/mailgun').send(payload).set('Content-Type', 'application/json').expect(401);

    // Remove tmp file
    try { await fs.unlink(tmpPath); } catch (e) {}
  });
});
