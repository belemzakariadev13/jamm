import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  async onModuleInit() {
    if (process.env.OPENAPI_MODE === 'true') {
      this.logger.log('OPENAPI_MODE=true — skipping database connection');
      return;
    }

    await this.$connect();
  }

  async onModuleDestroy() {
    if (process.env.OPENAPI_MODE === 'true') {
      this.logger.log('OPENAPI_MODE=true — skipping database disconnect');
      return;
    }

    await this.$disconnect();
  }
}
