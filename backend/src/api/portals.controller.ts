import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';

@Controller('portals')
export class PortalsController {
  constructor(private readonly prisma: PrismaService) {}

  @UseGuards(JwtGuard)
  @Get()
  async list(@Request() req: any, @Query('companyId') companyId?: string) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const where: any = {};
    if (companyId) where.companyId = companyId;
    if (recruiter) where.companyId = recruiter.companyId;
    return this.prisma.portal.findMany({ where, orderBy: { createdAt: 'desc' } });
  }

  @UseGuards(JwtGuard)
  @Get('slug/:slug')
  async getBySlug(@Param('slug') slug: string) {
    return this.prisma.portal.findUnique({ where: { slug } });
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  async get(@Param('id') id: string, @Request() req: any) {
    const portal = await this.prisma.portal.findUnique({ where: { id } });
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (!portal) throw new Error('Portal not found');
    if (portal.companyId && recruiter && portal.companyId !== recruiter.companyId) throw new Error('Access denied');
    return portal;
  }

  @UseGuards(JwtGuard)
  @Post()
  async create(@Body() body: any, @Request() req: any) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const data: any = {
      title: body.title,
      slug: body.slug,
      description: body.description || null,
      heroImageUrl: body.heroImageUrl || null,
      ctaText: body.ctaText || null,
      ctaUrl: body.ctaUrl || null,
      formConfig: body.formConfig || {},
      settings: body.settings || {},
      visibility: body.visibility || 'public',
      isActive: body.isActive !== undefined ? body.isActive : true,
    };
    if (recruiter) data.companyId = recruiter.companyId;
    return this.prisma.portal.create({ data });
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    const portal = await this.prisma.portal.findUnique({ where: { id } });
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (!portal) throw new Error('Portal not found');
    if (portal.companyId && recruiter && portal.companyId !== recruiter.companyId) throw new Error('Access denied');
    return this.prisma.portal.update({ where: { id }, data: body });
  }

  @UseGuards(JwtGuard)
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    const portal = await this.prisma.portal.findUnique({ where: { id } });
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (!portal) throw new Error('Portal not found');
    if (portal.companyId && recruiter && portal.companyId !== recruiter.companyId) throw new Error('Access denied');
    return this.prisma.portal.delete({ where: { id } });
  }
}
