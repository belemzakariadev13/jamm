import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { JwtGuard } from '../auth/jwt.guard';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService
  ) {}

  @UseGuards(JwtGuard)
  @Get()
  async list(@Request() req: any, @Query('page') page = '1', @Query('status') status?: string, @Query('recruiterEmail') recruiterEmail?: string) {
    const p = Number(page);
    const take = 20;
    const skip = (p - 1) * take;
    const where: any = {};

    // Filter by recruiter's company
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (recruiter) {
      where.companyId = recruiter.companyId;
    }

    if (status) where.status = status;
    if (recruiterEmail) where.recruiterEmail = recruiterEmail;

    return this.prisma.jobOffers.findMany({
      skip,
      take,
      where,
      include: {
        company: true,
        createdBy: true,
        applications: {
          include: {
            candidate: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  @UseGuards(JwtGuard)
  @Get(':id')
  async get(@Param('id') id: string, @Request() req: any) {
    // Check if user has access to this job offer
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({
      where: { id },
      include: {
        company: true,
        createdBy: true,
        jobSkills: true,
        applications: {
          include: {
            candidate: true,
            analysisLogs: true
          }
        }
      }
    });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new Error('Job offer not found or access denied');
    }

    return jobOffer;
  }

  @UseGuards(JwtGuard)
  @Post()
  async create(@Body() body: {
    title: string;
    recruiterEmail?: string;
    rawDescription: string;
    benchmarks?: any;
  }, @Request() req: any) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (!recruiter) {
      throw new Error('Recruiter not found');
    }

    return this.prisma.jobOffers.create({
      data: {
        companyId: recruiter.companyId,
        createdById: recruiter.id,
        title: body.title,
        recruiterEmail: body.recruiterEmail,
        rawDescription: body.rawDescription,
        benchmarks: body.benchmarks || {},
        status: 'OPEN'
      },
      include: {
        company: true,
        createdBy: true
      }
    });
  }

  @UseGuards(JwtGuard)
  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    // Check if user has access to this job offer
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({ where: { id } });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new Error('Job offer not found or access denied');
    }

    return this.prisma.jobOffers.update({
      where: { id },
      data: body,
      include: {
        company: true,
        createdBy: true
      }
    });
  }

  @UseGuards(JwtGuard)
  @Post(':id/generate-document')
  async generateDocument(@Param('id') id: string, @Body() body: any, @Request() req: any) {
    // Check access
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({ where: { id } });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new Error('Job offer not found or access denied');
    }

    const job = await this.queue.enqueueCV({ type: 'generate_job_doc', jobOfferId: id });
    return { jobId: job };
  }

  @UseGuards(JwtGuard)
  @Delete(':id')
  async delete(@Param('id') id: string, @Request() req: any) {
    // Check if user has access to this job offer
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({ where: { id } });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new Error('Job offer not found or access denied');
    }

    return this.prisma.jobOffers.delete({ where: { id } });
  }

  @UseGuards(JwtGuard)
  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body() body: { status: string }, @Request() req: any) {
    // Check if user has access to this job offer
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({ where: { id } });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new Error('Job offer not found or access denied');
    }

    return this.prisma.jobOffers.update({
      where: { id },
      data: { status: body.status },
      include: {
        company: true,
        createdBy: true
      }
    });
  }

  @UseGuards(JwtGuard)
  @Get(':id/status')
  async status(@Param('id') id: string) {
    // Prefer reading the ai_result file if exists
    const outPath = `./tmp/ai_result_${id}.json`;
    const fs = require('fs');
    if (fs.existsSync(outPath)) {
      const content = fs.readFileSync(outPath, 'utf8');
      return JSON.parse(content);
    }

    // Otherwise, check the bull queue for job status
    const queue = this.queue.getBullQueue();
    if (queue && typeof (queue as any).getJob === 'function') {
      const job = await (queue as any).getJob(id);
      if (job) {
        const state = await job.getState();
        const progress = await job.getProgress();
        return { jobId: id, status: state, progress };
      }
    }

    return { jobId: id, status: 'PENDING' };
  }
}
