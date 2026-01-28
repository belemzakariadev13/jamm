import { Controller, Get, Post, Param, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { BasicAuthGuard } from './basic-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('admin/refresh-tokens')
@UseGuards(BasicAuthGuard, RolesGuard)
@Roles('ADMIN')
export class RefreshTokensController {
  constructor(private readonly svc: AdminService) {}

  @Get()
  async list() {
    return this.svc.listRefreshTokens(200);
  }

  @Post(':id/revoke')
  async revoke(@Param('id') id: string) {
    return this.svc.revokeRefreshTokenById(id);
  }
}
