import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards, Request, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueueService } from '../queue/queue.service';
import { JwtGuard } from '../auth/jwt.guard';
import { OptionalJwtAuthGuard } from '../auth/optional-jwt.guard';

@Controller('jobs')
export class JobsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly queue: QueueService
  ) { }

  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  async list(@Request() req: any, @Query('page') page = '1', @Query('take') takeParam?: string, @Query('status') status?: string, @Query('recruiterEmail') recruiterEmail?: string, @Query('all') all?: string) {
    const p = Number(page || '1');
    const take = takeParam ? Number(takeParam) : 20;
    const skip = (p - 1) * take;
    const where: any = {};

    // If user is authenticated, filter by their company
    let recruiter: any = null;
    try {
      if (req.user) {
        recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
      } else {
        recruiter = null;
      }
    } catch (e) {
      recruiter = null;
    }

    if (recruiter) {
      where.companyId = recruiter.companyId;
    } else {
      // Public listing: only show OPEN offers
      where.status = 'OPEN';
    }

    if (status) where.status = status;
    if (recruiterEmail) where.recruiterEmail = recruiterEmail;

    // If all=true is provided, return all matching offers without pagination
    if (all && String(all).toLowerCase() === 'true') {
      const jobs = await this.prisma.jobOffers.findMany({
        where,
        include: {
          company: true,
          createdBy: true,
          applications: {
            select: {
              id: true,
              status: true,
              receivedAt: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return jobs.map(job => {
        const total = job.applications.length;
        const isNew = (s: string) => ['new', 'nouveau', 'pending'].includes((s || '').toLowerCase());
        const newCount = job.applications.filter(a => isNew(a.status)).length;

        return {
          ...job,
          pipelineStats: {
            candidates: total,
            new: newCount,
            interview: 0,
            hired: job.applications.filter(a => (a.status || '').toLowerCase() === 'hired').length
          }
        };
      });
    }

    const jobs = await this.prisma.jobOffers.findMany({
      skip,
      take,
      where,
      include: {
        company: true,
        createdBy: true,
        applications: {
          select: {
            id: true,
            status: true,
            receivedAt: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Enrich with calculated stats
    return jobs.map(job => {
      const total = job.applications.length;
      // Assume 'NEW' or 'NOUVEAU' is the status for new cands. 
      // Also check if created recently if status is ambiguous? No, stick to status.
      // Case insensitive check for 'new', 'nouveau', or 'pending'
      const isNew = (s: string) => ['new', 'nouveau', 'pending'].includes((s || '').toLowerCase());
      const newCount = job.applications.filter(a => isNew(a.status)).length;

      return {
        ...job,
        pipelineStats: {
          candidates: total,
          new: newCount,
          interview: 0, // Placeholder for now or implement logic if stages are known
          hired: job.applications.filter(a => (a.status || '').toLowerCase() === 'hired').length
        }
      };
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
      throw new NotFoundException('Job offer not found or access denied');
    }

    return {
      ...jobOffer,
      pipelineStats: {
        candidates: jobOffer.applications.length,
        new: jobOffer.applications.filter(a => ['new', 'nouveau', 'pending'].includes((a.status || '').toLowerCase())).length,
        interview: 0,
        hired: jobOffer.applications.filter(a => (a.status || '').toLowerCase() === 'hired').length
      }
    };
  }

  @UseGuards(JwtGuard)
  @Post()
  async create(@Body() body: {
    title: string;
    recruiterEmail?: string;
    rawDescription: string;
    benchmarks?: any;
    contractType?: string;
    workLocation?: string;
    workMode?: string;
    expiresAt?: string;
    postedAt?: string;
  }, @Request() req: any) {
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    if (!recruiter) {
      throw new Error('Recruiter not found');
    }

    // Parse dates safely
    let expiresAt: Date | undefined = undefined;
    if (body.expiresAt) {
      const d = new Date(body.expiresAt);
      if (!isNaN(d.getTime())) expiresAt = d;
    }

    let postedAt: Date | undefined = undefined;
    if (body.postedAt) {
      const p = new Date(body.postedAt);
      if (!isNaN(p.getTime())) postedAt = p;
    } else {
      // default postedAt to now
      postedAt = new Date();
    }

    return this.prisma.jobOffers.create({
      data: {
        companyId: recruiter.companyId,
        createdById: recruiter.id,
        title: body.title,
        recruiterEmail: body.recruiterEmail,
        rawDescription: body.rawDescription,
        benchmarks: body.benchmarks || {},
        status: 'OPEN',
        contractType: body.contractType || undefined,
        workLocation: body.workLocation || undefined,
        workMode: body.workMode || undefined,
        postedAt,
        expiresAt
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
  @Patch(':id/skills')
  async updateSkills(
    @Param('id') id: string,
    @Body() body: { skills: Array<{ name: string; weight: number }> },
    @Request() req: any
  ) {
    // Verify job belongs to user's company
    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: req.user.sub } });
    const jobOffer = await this.prisma.jobOffers.findUnique({ where: { id } });

    if (!jobOffer || (recruiter && jobOffer.companyId !== recruiter.companyId)) {
      throw new NotFoundException('Job offer not found or access denied');
    }

    // Validate skills data
    if (!Array.isArray(body.skills)) {
      throw new Error('Skills must be an array');
    }

    for (const skill of body.skills) {
      if (!skill.name || typeof skill.weight !== 'number') {
        throw new Error('Each skill must have a name and weight');
      }
      if (skill.weight < 0 || skill.weight > 100) {
        throw new Error('Weight must be between 0 and 100');
      }
    }

    // Update skills using existing DbService method
    await this.prisma.jobSkill.deleteMany({ where: { jobOfferId: id } });
    const data = body.skills.map(s => ({ jobOfferId: id, name: s.name, weight: Math.round(s.weight) }));
    await this.prisma.jobSkill.createMany({ data });

    // Return updated job with skills
    const updated = await this.prisma.jobOffers.findUnique({
      where: { id },
      include: { jobSkills: true }
    });

    return updated;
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
