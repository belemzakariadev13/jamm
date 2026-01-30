import { Module } from '@nestjs/common';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { FilesUploadService } from './files-upload.service';
import { S3Service } from './s3.service';
import { QueueModule } from '../queue/queue.module';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [QueueModule, PrismaModule, AuthModule, AiModule],
  controllers: [FilesController],
  providers: [FilesService, FilesUploadService, S3Service],
})
export class FilesModule {}