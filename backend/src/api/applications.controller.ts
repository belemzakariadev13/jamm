import { Controller, Get, Param, Patch, Body, Query, UseGuards, Req, NotFoundException, ForbiddenException, Post } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtGuard } from '../auth/jwt.guard';
import { DbService } from '../db/db.service';
import { QueueService } from '../queue/queue.service';
import { AiService } from '../ai/ai.service';

@Controller('applications')
export class ApplicationsController {
  constructor(private readonly prisma: PrismaService, private readonly db: DbService, private readonly queue: QueueService, private readonly aiService: AiService) {}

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
  @Get(':id/images')
  async images(@Param('id') id: string, @Req() req: any) {
    const appRec = await this.prisma.applications.findUnique({ where: { id }, include: { jobOffer: true } });
    if (!appRec) throw new NotFoundException('Application not found');

    const user = req.user as any;
    if (!user) throw new ForbiddenException('Unauthorized');
    if (user.role !== 'ADMIN') {
      const ownerId = appRec.jobOffer?.createdById ?? null;
      if (!ownerId || ownerId !== (user as any).sub) throw new ForbiddenException('Forbidden');
    }

    const images = await this.db.listCvImages(id);
    return images;
  }

  @UseGuards(JwtGuard)
  @Post(':id/summary')
  async summarize(@Param('id') id: string, @Body() body: { source?: 'email' | 'cv' | 'text'; text?: string }, @Req() req: any) {
    const appRec = await this.prisma.applications.findUnique({ where: { id }, include: { jobOffer: true } });
    if (!appRec) throw new NotFoundException('Application not found');

    const user = req.user as any;
    if (!user) throw new ForbiddenException('Unauthorized');
    if (user.role !== 'ADMIN') {
      const ownerId = appRec.jobOffer?.createdById ?? null;
      if (!ownerId || ownerId !== (user as any).sub) throw new ForbiddenException('Forbidden');
    }

    // Determine text source
    let text = '';
    if (body?.text) {
      text = body.text;
    } else if (body?.source === 'email' || (!body?.source && appRec.emailBody)) {
      text = appRec.emailBody ?? '';
    } else if (body?.source === 'cv' || (!body?.source && appRec.cvFileUrl)) {
      const url = appRec.cvFileUrl ?? '';
      if (!url) throw new NotFoundException('No CV file available');
      const buffer = await this.queue.downloadAttachmentToBuffer(url);
      if (!buffer) throw new NotFoundException('Failed to download CV');
      try {
        text = await this.queue.extractTextFromBuffer(buffer);
      } catch (e) {
        throw new NotFoundException('Failed to extract text from CV');
      }
    }

    if (!text || text.trim().length < 10) throw new NotFoundException('No meaningful text to summarize');

    // Call AiService to summarize
    const summary = await this.aiService.summarize(text);

    // Persist summary inside aiAnalysisReport JSON
    const existing = appRec.aiAnalysisReport ?? {};
    const updated = { ...(existing as any), summary };
    await this.prisma.applications.update({ where: { id }, data: { aiAnalysisReport: updated } });

    return { summary };
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  async patch(@Param('id') id: string, @Body() body: any) {
    return this.prisma.applications.update({ where: { id }, data: body });
  }
}
