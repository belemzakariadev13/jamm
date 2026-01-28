// This script runs in a constrained mode to avoid starting DB/Redis connections during OpenAPI generation.
process.env.OPENAPI_MODE = 'true';
process.env.NODE_ENV = process.env.NODE_ENV || 'test';

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { writeFile } from 'fs/promises';

async function run() {
  console.log('generate-openapi: booting Nest app (OPENAPI_MODE=true)');
  let app: any;
  try {
    app = await NestFactory.create(AppModule, { logger: false });
    console.log('generate-openapi: full app created');
  } catch (e) {
    console.error('Failed to create Nest app with error:', e?.stack ?? e);
    throw e;
  }

  const options = new DocumentBuilder()
    .setTitle('GAYA ATS API')
    .setDescription('API documentation for GAYA applicant tracking system')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  console.log('generate-openapi: building document');
  const doc = SwaggerModule.createDocument(app, options);
  console.log('generate-openapi: document created, writing file');
  await writeFile('./docs/openapi.json', JSON.stringify(doc, null, 2), 'utf8');
  console.log('Generated docs/openapi.json');
  await app.close();
}

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

run().catch((e) => {
  console.error('Run failed:', e?.stack ?? e);
  process.exit(1);
});