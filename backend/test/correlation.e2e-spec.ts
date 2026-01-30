import request from 'supertest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';

describe('Correlation ID middleware', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    // Load correlation middleware for test
    try {
      const { correlationMiddleware } = require('../src/common/correlation.middleware');
      app.use(correlationMiddleware);
    } catch (e) {
      // ignore
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it.skip('adds X-Request-Id header', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.headers['x-request-id']).toBeDefined();
  });
});