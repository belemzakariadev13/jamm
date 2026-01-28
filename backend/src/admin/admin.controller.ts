import { Controller, Get, Param, Delete, Post, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { BasicAuthGuard } from './basic-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';

@Controller('admin/dlq')
@UseGuards(BasicAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly svc: AdminService) {}

  @Get()
  async list() {
    return this.svc.listDlqEntries(100);
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    return this.svc.getDlqEntry(id);
  }

  @Post(':id/requeue')
  async requeue(@Param('id') id: string) {
    return this.svc.requeueDlqEntry(id);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.svc.purgeDlqEntry(id);
  }
}
