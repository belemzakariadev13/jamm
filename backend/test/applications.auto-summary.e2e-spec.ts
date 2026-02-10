import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import * as fs from 'fs';
import { join } from 'path';

jest.setTimeout(60000);

describe('Applications auto-summary (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('uploads CV and application gets a persisted summary', async () => {
    // login as seed
    const login = await request(app.getHttpServer()).post('/api/auth/login').send({ email: 'seed@seed.co', password: 'seed123' }).expect(201);
    const token = login.body.accessToken;

    // upload CV
    const up = await request(app.getHttpServer()).post('/api/files/upload-cv').set('Authorization', `Bearer ${token}`).attach('files', join(process.cwd(), 'uploads', 'MonCV.pdf')).expect(201);
    expect(up.body.results && up.body.results.length > 0).toBeTruthy();
    const jobId = up.body.results[0].jobId;
    expect(jobId).toBeTruthy();

    // Wait for tmp/ai_result_<jobId>.json to appear
    const outPath = join(process.cwd(), 'tmp', `ai_result_${jobId}.json`);
    let attempts = 0;
    while (attempts < 40) { // ~20s max
      if (fs.existsSync(outPath)) break;
      await new Promise(r => setTimeout(r, 500));
      attempts++;
    }
    expect(fs.existsSync(outPath)).toBeTruthy();

    const res = JSON.parse(fs.readFileSync(outPath, 'utf8'));
    expect(res.aiResult).toBeDefined();
    expect(res.aiResult.summary || res.aiResult.summary === '').toBeDefined();

    // If summary present, ensure it's persisted to application
    const appId = res.persisted?.applicationId;
    expect(appId).toBeTruthy();

    const getApp = await request(app.getHttpServer()).get(`/api/applications/${appId}`).set('Authorization', `Bearer ${token}`).expect(200);
    expect(getApp.body.aiAnalysisReport).toBeDefined();
    expect(getApp.body.aiAnalysisReport.summary).toBeDefined();
    expect(typeof getApp.body.aiAnalysisReport.summary).toBe('string');
    expect(getApp.body.aiAnalysisReport.summary.length).toBeGreaterThan(5);
  });
});
