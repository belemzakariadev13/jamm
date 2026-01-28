import { Controller, Get, Param, Patch, Body, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtGuard)
  @Get()
  async list(@Query('page') page = '1', @Query('status') status?: string, @Query('minScore') minScore?: string) {
    const p = Number(page);
    const take = 20;
    const skip = (p - 1) * take;
    const where: any = {};
    if (status) where.status = status;
    if (minScore) where.score = { gte: Number(minScore) };
    return this.prisma.applications.findMany({ skip, take, where, include: { candidate: true } });
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  async get(@Param('id') id: string) {
    return this.prisma.applications.findUnique({ where: { id }, include: { candidate: true, analysisLogs: true } });
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  async patch(@Param('id') id: string, @Body() body: any) {
    return this.prisma.applications.update({ where: { id }, data: body });
  }
}
