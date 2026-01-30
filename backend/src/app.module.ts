import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { WebhooksModule } from './webhooks/webhooks.module';
import { QueueModule } from './queue/queue.module';
import { AuthModule } from './auth/auth.module';
import { MetricsService } from './metrics/metrics.service';
import { FilesModule } from './files/files.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [WebhooksModule, QueueModule, AuthModule, FilesModule, PrismaModule],
  controllers: [AppController, require('./health/health.controller').HealthController],
  providers: [AppService, MetricsService],
})
export class AppModule {}
