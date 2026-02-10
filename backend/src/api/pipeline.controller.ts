import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';
import { createStageSchema, updateStageSchema, createItemSchema, updateItemSchema, moveItemSchema } from './dto/pipeline.dto';

@Controller('pipeline')
export class PipelineController {
  constructor(private readonly prisma: PrismaService) {}

  // Stages
  @UseGuards(JwtGuard)
  @Get('jobs/:jobId/stages')
  async listStages(@Param('jobId') jobId: string, @Request() req: any) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const job = await this.prisma.jobOffers.findUnique({ where: { id: jobId } });
    if (!job) throw new Error('Job not found');
    if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

    return this.prisma.pipelineStage.findMany({ where: { jobOfferId: jobId }, orderBy: { position: 'asc' } });
  }

  @UseGuards(JwtGuard)
  @Post('jobs/:jobId/stages')
  async createStage(@Param('jobId') jobId: string, @Body() body: any, @Request() req: any) {
    try {
      const dto = createStageSchema.parse(body);
      const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      const job = await this.prisma.jobOffers.findUnique({ where: { id: jobId } });
      if (!job) throw new Error('Job not found');
      if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

      return this.prisma.pipelineStage.create({
        data: {
          jobOfferId: jobId,
          name: dto.name,
          slug: dto.slug,
          position: dto.position || 0,
          color: dto.color || null
        }
      });
    } catch (e: any) {
      throw new BadRequestException(e?.errors || e?.message || 'Invalid payload');
    }
  }

  @UseGuards(JwtGuard)
  @Patch('stages/:id')
  async updateStage(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    try {
      const dto = updateStageSchema.parse(body);
      const stage = await this.prisma.pipelineStage.findUnique({ where: { id } });
      if (!stage) throw new Error('Stage not found');
      const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
      if (!job) throw new Error('Job not found');
      if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

      return this.prisma.pipelineStage.update({ where: { id }, data: dto });
    } catch (e: any) {
      throw new BadRequestException(e?.errors || e?.message || 'Invalid payload');
    }
  }

  @UseGuards(JwtGuard)
  @Delete('stages/:id')
  async deleteStage(@Param('id') id: string, @Request() req: any) {
    const stage = await this.prisma.pipelineStage.findUnique({ where: { id } });
    if (!stage) throw new Error('Stage not found');
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
    if (!job) throw new Error('Job not found');
    if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

    return this.prisma.pipelineStage.delete({ where: { id } });
  }

  // Items
  @UseGuards(JwtGuard)
  @Get('jobs/:jobId/items')
  async listItems(@Param('jobId') jobId: string, @Request() req: any) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const job = await this.prisma.jobOffers.findUnique({ where: { id: jobId } });
    if (!job) throw new Error('Job not found');
    if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

    return this.prisma.pipelineItem.findMany({
      where: { stage: { jobOfferId: jobId } },
      include: { application: { include: { candidate: true } }, assignedTo: true }
    });
  }

  @UseGuards(JwtGuard)
  @Post('items')
  async createItem(@Body() body: any, @Request() req: any) {
    try {
      const dto = createItemSchema.parse(body);
      // body: { applicationId, stageId, assignedToId?, position? }
      const application = await this.prisma.applications.findUnique({ where: { id: dto.applicationId } });
      if (!application) throw new Error('Application not found');
      const stage = await this.prisma.pipelineStage.findUnique({ where: { id: dto.stageId } });
      if (!stage) throw new Error('Stage not found');
      const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
      if (!job) throw new Error('Job not found');
      if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

      return this.prisma.pipelineItem.create({
        data: {
          applicationId: dto.applicationId,
          stageId: dto.stageId,
          position: dto.position || 0,
          assignedToId: dto.assignedToId || null
        },
        include: { application: { include: { candidate: true } }, assignedTo: true }
      });
    } catch (e: any) {
      throw new BadRequestException(e?.errors || e?.message || 'Invalid payload');
    }
  }

  @UseGuards(JwtGuard)
  @Patch('items/:id')
  async updateItem(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    try {
      const dto = updateItemSchema.parse(body);
      const item = await this.prisma.pipelineItem.findUnique({ where: { id } });
      if (!item) throw new Error('Item not found');
      const stage = await this.prisma.pipelineStage.findUnique({ where: { id: item.stageId } });
      if (!stage) throw new Error('Stage not found');
      const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
      if (!job) throw new Error('Job not found');
      if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

      return this.prisma.pipelineItem.update({ where: { id }, data: dto });
    } catch (e: any) {
      throw new BadRequestException(e?.errors || e?.message || 'Invalid payload');
    }
  }

  @UseGuards(JwtGuard)
  @Delete('items/:id')
  async deleteItem(@Param('id') id: string, @Request() req: any) {
    const item = await this.prisma.pipelineItem.findUnique({ where: { id } });
    if (!item) throw new Error('Item not found');
    const stage = await this.prisma.pipelineStage.findUnique({ where: { id: item.stageId } });
    if (!stage) throw new Error('Stage not found');
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
    if (!job) throw new Error('Job not found');
    if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

    return this.prisma.pipelineItem.delete({ where: { id } });
  }

  // Move item and log event
  @UseGuards(JwtGuard)
  @Post('items/:id/move')
  async moveItem(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    try {
      const dto = moveItemSchema.parse(body);
      const item = await this.prisma.pipelineItem.findUnique({ where: { id } });
      if (!item) throw new Error('Item not found');
      const fromStage = await this.prisma.pipelineStage.findUnique({ where: { id: item.stageId } });
      if (!fromStage) throw new Error('Source stage not found');
      const toStage = await this.prisma.pipelineStage.findUnique({ where: { id: dto.toStageId } });
      if (!toStage) throw new Error('Destination stage not found');
      const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      const job = await this.prisma.jobOffers.findUnique({ where: { id: fromStage.jobOfferId } });
      if (!job) throw new Error('Job not found');
      if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

      // Update item stage and position
      const updated = await this.prisma.pipelineItem.update({ where: { id }, data: { stageId: dto.toStageId, position: dto.position || 0 } });

      // Create event
      await this.prisma.pipelineEvent.create({
        data: {
          pipelineItemId: id,
          fromStageId: fromStage.id,
          toStageId: toStage.id,
          byRecruiterId: recruiter ? recruiter.id : null,
          meta: (dto.meta || {}) as any
        }
      });

      return updated;
    } catch (e: any) {
      throw new BadRequestException(e?.errors || e?.message || 'Invalid payload');
    }
  }

  @UseGuards(JwtGuard)
  @Get('items/:id/events')
  async getEvents(@Param('id') id: string, @Request() req: any) {
    const item = await this.prisma.pipelineItem.findUnique({ where: { id } });
    if (!item) throw new Error('Item not found');
    const stage = await this.prisma.pipelineStage.findUnique({ where: { id: item.stageId } });
    if (!stage) throw new Error('Stage not found');
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const job = await this.prisma.jobOffers.findUnique({ where: { id: stage.jobOfferId } });
    if (!job) throw new Error('Job not found');
    if (recruiter && job.companyId !== recruiter.companyId) throw new Error('Access denied');

    return this.prisma.pipelineEvent.findMany({ where: { pipelineItemId: id }, orderBy: { createdAt: 'desc' } });
  }

  @UseGuards(JwtGuard)
  @Get('events')
  async listEvents(@Query('pipelineItemId') pipelineItemId?: string) {
    const where: any = {};
    if (pipelineItemId) where.pipelineItemId = pipelineItemId;
    return this.prisma.pipelineEvent.findMany({ where, orderBy: { createdAt: 'desc' } });
  }
}
