import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { WebhooksModule } from './webhooks/webhooks.module';
import { QueueModule } from './queue/queue.module';
import { AuthModule } from './auth/auth.module';
import { MetricsService } from './metrics/metrics.service';
import { FilesController } from './files/files.controller';
import { S3Service } from './files/s3.service';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [WebhooksModule, QueueModule, AuthModule, PrismaModule],
  controllers: [AppController, require('./health/health.controller').HealthController, FilesController],
  providers: [AppService, MetricsService, S3Service],
})
export class AppModule {}
