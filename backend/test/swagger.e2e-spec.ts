import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

jest.setTimeout(30000);

describe('Swagger OpenAPI', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves /docs and /openapi.json', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);
    const res = await request(app.getHttpServer()).get('/openapi.json').expect(200);
    expect(res.body.openapi || res.body.swagger).toBeDefined();
  });
});