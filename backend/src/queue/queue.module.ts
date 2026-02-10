import { Module, forwardRef } from '@nestjs/common';
import { QueueService } from './queue.service';
import { AiModule } from '../ai/ai.module';
import { PrismaModule } from '../prisma/prisma.module';
import { DbService } from '../db/db.service';
import { FilesModule } from '../files/files.module';
import { DlqMonitorService } from './dlq-monitor.service';
import { AdminService } from '../admin/admin.service';
import { AdminController } from '../admin/admin.controller';
import { RefreshTokensController } from '../admin/refresh-tokens.controller';
import { BasicAuthGuard } from '../admin/basic-auth.guard';
import { AuthModule } from '../auth/auth.module';
import { ApplicationsController } from '../api/applications.controller';
import { CandidatesController } from '../api/candidates.controller';
import { JobsController } from '../api/jobs.controller';
import { MetricsService } from '../metrics/metrics.service';

@Module({
  imports: [AiModule, PrismaModule, FilesModule, forwardRef(() => AuthModule)],
  providers: [QueueService, DbService, DlqMonitorService, AdminService, BasicAuthGuard, MetricsService],
  controllers: [AdminController, RefreshTokensController, ApplicationsController, CandidatesController, JobsController, require('../api/portals.controller').PortalsController, require('../api/pipeline.controller').PipelineController],
  exports: [QueueService, DbService],
})
export class QueueModule {}
