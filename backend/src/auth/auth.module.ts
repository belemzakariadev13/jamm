import { Module, forwardRef } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { JwtGuard } from './jwt.guard';
import { RolesGuard } from './roles.guard';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [PrismaModule, forwardRef(() => QueueModule)],
  providers: [AuthService, JwtGuard, RolesGuard],
  controllers: [AuthController],
  exports: [AuthService, JwtGuard, RolesGuard],
})
export class AuthModule {}
