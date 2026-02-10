import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomUUID } from 'crypto';

@Injectable()
export class DbService {
  private readonly logger = new Logger(DbService.name);
  constructor(private readonly prisma: PrismaService) {}

  async upsertCandidateByEmail(email: string | null, data: any) {
    if (!email) {
      email = `no-email-${randomUUID()}@local.invalid`;
    }
    const cand = await this.prisma.candidates.upsert({
      where: { email },
      update: {
        firstName: data.firstName ?? undefined,
        lastName: data.lastName ?? undefined,
        phone: data.phone ?? undefined,
        linkedinUrl: data.linkedinUrl ?? undefined,
        totalExperienceYears: data.totalExperienceYears ?? undefined,
      },
      create: {
        email,
        firstName: data.firstName ?? undefined,
        lastName: data.lastName ?? undefined,
        phone: data.phone ?? undefined,
        linkedinUrl: data.linkedinUrl ?? undefined,
        totalExperienceYears: data.totalExperienceYears ?? undefined,
      },
    });
    return cand;
  }

  async createApplication(payload: {
    jobOfferId?: string | null;
    candidateId: string;
    cvFileUrl?: string | null;
    emailBody?: string | null;
    score?: number | null;
    aiAnalysisReport?: any;
  }) {
    const app = await this.prisma.applications.create({
      data: {
        jobOfferId: payload.jobOfferId ?? null,
        candidateId: payload.candidateId,
        cvFileUrl: payload.cvFileUrl ?? null,
        emailBody: payload.emailBody ?? null,
        score: payload.score ?? null,
        aiAnalysisReport: payload.aiAnalysisReport ?? {},
        status: 'TO_REVIEW',
      },
    });
    return app;
  }

  async createAnalysisLog(applicationId: string | null, step: string, errorMessage?: string | null, durationMs?: number | null) {
    let appId = applicationId;
    if (!appId) {
      // create a placeholder candidate and application to satisfy FK constraints
      const cand = await this.upsertCandidateByEmail(null, {});
      const app = await this.prisma.applications.create({ data: { candidateId: cand.id, jobOfferId: null, status: 'PENDING_ANALYSIS' } });
      appId = app.id;
    }
    return this.prisma.analysisLogs.create({ data: { applicationId: appId, step, errorMessage: errorMessage ?? null, durationMs: durationMs ?? null } });
  }

  async createDlqEntry(originalJobId: string, payload: any, failedReason: string | null, attemptsMade: number) {
    return this.prisma.dlqEntries.create({ data: { originalJobId, payload: payload ?? {}, failedReason: failedReason ?? null, attemptsMade } });
  }

  // Refresh token helpers
  async createRefreshToken(recruiterId: string, token: string, expiresAt: Date, sessionId?: string) {
    const sessionIdToUse = sessionId || randomUUID();
    return this.prisma.refreshTokens.create({ data: { recruiterId, token, expiresAt, sessionId: sessionIdToUse } });
  }

  async findRefreshToken(token: string) {
    return this.prisma.refreshTokens.findUnique({ where: { token } });
  }

  async revokeRefreshToken(id: string) {
    return this.prisma.refreshTokens.update({ where: { id }, data: { revoked: true } });
  }

  async revokeAllUserSessions(recruiterId: string, exceptSessionId?: string) {
    const whereClause: any = { recruiterId, revoked: false };
    if (exceptSessionId) {
      whereClause.sessionId = { not: exceptSessionId };
    }
    return this.prisma.refreshTokens.updateMany({
      where: whereClause,
      data: { revoked: true }
    });
  }

  async listRefreshTokens(limit = 100) {
    return this.prisma.refreshTokens.findMany({ orderBy: { createdAt: 'desc' }, take: limit, include: { recruiter: true } });
  }

  async findJobOfferByRecruiterEmail(email: string) {
    return this.prisma.jobOffers.findFirst({
      where: { recruiterEmail: email }
    });
  }

  async getJobOfferById(id: string) {
    return this.prisma.jobOffers.findUnique({ where: { id } });
  }

  async setJobPublishPdf(jobOfferId: string, url: string, publicId?: string) {
    return this.prisma.jobOffers.update({ where: { id: jobOfferId }, data: { publishPdfUrl: url, publishPdfCloudinaryId: publicId ?? undefined } });
  }

  async clearJobSkills(jobOfferId: string) {
    return this.prisma.jobSkill.deleteMany({ where: { jobOfferId } });
  }

  async createJobSkills(jobOfferId: string, skills: Array<{ name: string; weight: number }>) {
    // Replace existing skills atomically
    await this.clearJobSkills(jobOfferId);
    const data = skills.map(s => ({ jobOfferId, name: s.name, weight: Math.round(s.weight) }));
    return this.prisma.jobSkill.createMany({ data });
  }

  // Persist an extracted CV image for an application
  async createCvImage(applicationId: string, data: { url: string; width?: number | null; height?: number | null; isFace?: boolean; filename?: string | null }) {
    return this.prisma.cvImages.create({ data: { applicationId, url: data.url, width: data.width ?? null, height: data.height ?? null, isFace: data.isFace ?? false, filename: data.filename ?? null } });
  }

  async listCvImages(applicationId: string) {
    return this.prisma.cvImages.findMany({ where: { applicationId } });
  }

}
