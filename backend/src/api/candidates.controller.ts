import { Controller, Get, Param, Patch, Body, Query, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';

@Controller('candidates')
export class CandidatesController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtGuard)
  @Get()
  async list(@Query('page') page = '1', @Query('email') email?: string) {
    const p = Number(page);
    const take = 20;
    const skip = (p - 1) * take;
    const where: any = {};
    if (email) where.email = { contains: email };
    return this.prisma.candidates.findMany({ skip, take, where });
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  async get(@Param('id') id: string) {
    return this.prisma.candidates.findUnique({ where: { id }, include: { applications: true } });
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  async patch(@Param('id') id: string, @Body() body: any) {
    return this.prisma.candidates.update({ where: { id }, data: body });
  }
}
