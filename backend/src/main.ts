import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { QueueService } from './queue/queue.service';
import { MetricsService } from './metrics/metrics.service';
import { ValidationPipe } from '@nestjs/common';

async function basicAuthMiddleware(req: any, res: any, next: any) {
  const user = process.env.BULL_BOARD_USER;
  const pass = process.env.BULL_BOARD_PASS;
  if (!user || !pass) return next();

  const auth = req.headers?.authorization;
  if (!auth || !auth.startsWith('Basic ')) return res.status(401).set('WWW-Authenticate', 'Basic').send('Unauthorized');
  const creds = Buffer.from(auth.split(' ')[1], 'base64').toString('utf8');
  const [u, p] = creds.split(':');
  if (u === user && p === pass) return next();
  return res.status(401).set('WWW-Authenticate', 'Basic').send('Unauthorized');
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Enable CORS with credentials so we can use HttpOnly refresh cookies
  app.enableCors({ origin: true, credentials: true });

  // Cookie parser (needed to read HttpOnly cookies)
  try {
    const cookieParser = require('cookie-parser');
    app.use(cookieParser());
  } catch (e) {
    console.warn('cookie-parser not installed; refresh tokens via cookies will not work until cookie-parser is added');
  }

  // Set global prefix for API routes
  app.setGlobalPrefix('api');

  // Ensure modules are initialized
  await app.init();

  // Global validation pipe to validate incoming DTOs (enable only if class-validator is installed)
  try {
    // Require here so we don't crash if the package is missing in some environments
    require('class-validator');
    require('class-transformer');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  } catch (e) {
    console.warn('ValidationPipe not enabled (missing class-validator/class-transformer). Zod is used in controllers for validation.');
  }

  // Correlation id middleware & logging interceptor
  try { const { correlationMiddleware } = require('./common/correlation.middleware'); app.use(correlationMiddleware); const { LoggingInterceptor } = require('./common/logging.interceptor'); app.useGlobalInterceptors(new LoggingInterceptor()); } catch(e) { console.warn('Could not mount correlation/logging middlewares', e); }

  // Metrics endpoint
  try {
    const metricsService = app.get(MetricsService) as any;
    app.getHttpAdapter().get('/metrics', async (req: any, res: any) => {
      try {
        // Allow basic auth (BULL_BOARD_USER) or Bearer token with ADMIN role
        const auth = req.headers?.authorization ?? '';
        let ok = false;
        if (auth && auth.startsWith('Basic ')) {
          const creds = Buffer.from(auth.split(' ')[1], 'base64').toString('utf8');
          const [u, p] = creds.split(':');
          if (u === process.env.BULL_BOARD_USER && p === process.env.BULL_BOARD_PASS) ok = true;
        }
        if (!ok && auth && auth.startsWith('Bearer ')) {
          try {
            const token = auth.split(' ')[1];
            const jwt = require('jsonwebtoken');
            const payload = jwt.verify(token, process.env.JWT_SECRET ?? 'dev_secret_change_me');
            if (payload && (payload as any).role === 'ADMIN') ok = true;
          } catch (e) {
            ok = false;
          }
        }

        if (!ok) return res.status(401).send('Unauthorized');

        const body = await metricsService.metrics();
        res.setHeader('Content-Type', 'text/plain; version=0.0.4');
        res.send(body);
      } catch (e) {
        res.status(500).send('Could not collect metrics');
      }
    });
    console.log('Metrics endpoint mounted at /metrics');
  } catch (e) {
    console.warn('Metrics service not available', e);
  }

  // Swagger / OpenAPI
  try {
    const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
    const options = new DocumentBuilder()
      .setTitle('GAYA ATS API')
      .setDescription('API documentation for GAYA applicant tracking system')
      .setVersion('1.0.0')
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, options);
    SwaggerModule.setup('/docs', app, document);
    // expose raw JSON
    app.getHttpAdapter().get('/openapi.json', (req: any, res: any) => res.json(document));
    console.log('Swagger UI mounted at /docs and openapi at /openapi.json');
  } catch (e) {
    console.warn('Failed to mount Swagger', e);
  }

  // Optionally mount Bull Board if enabled
  if (process.env.ENABLE_BULL_BOARD === 'true') {
    try {
      const { createBullBoard } = await import('@bull-board/api');
      const { ExpressAdapter } = await import('@bull-board/express');
      const { BullMQAdapter } = await import('@bull-board/api/bullMQAdapter.js');
      const queueService = app.get(QueueService);
      const queue = queueService.getBullQueue();
      if (!queue) throw new Error('Queue instance not available yet');

      const serverAdapter = new ExpressAdapter();
      serverAdapter.setBasePath('/admin/queues');
      // types between bull-board and bullmq can be incompatible depending on versions; cast to any to avoid TS issues in utils
      createBullBoard({ queues: [new (BullMQAdapter as any)(queue)], serverAdapter });

      app.use('/admin/queues', basicAuthMiddleware);
      app.use('/admin/queues', serverAdapter.getRouter());
      console.log('Bull Board mounted at /admin/queues');
    } catch (e) {
      console.warn('Failed to mount Bull Board:', e);
    }
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
