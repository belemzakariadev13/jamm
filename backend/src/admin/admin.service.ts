import { Injectable, Logger } from '@nestjs/common';
import { DbService } from '../db/db.service';
import { QueueService } from '../queue/queue.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  constructor(private readonly db: DbService, private readonly queue: QueueService) {}

  async listDlqEntries(limit = 50) {
    return this.db['prisma'].dlqEntries.findMany({ orderBy: { movedAt: 'desc' }, take: limit });
  }

  async findDlqEntriesCount() {
    return this.db['prisma'].dlqEntries.count();
  }
  async getDlqEntry(id: string) {
    return this.db['prisma'].dlqEntries.findUnique({ where: { id } });
  }

  async purgeDlqEntry(id: string) {
    return this.db['prisma'].dlqEntries.delete({ where: { id } });
  }

  async requeueDlqEntry(id: string) {
    const entry = await this.getDlqEntry(id);
    if (!entry) throw new Error('DLQ entry not found');

    // re-add to main queue
    // payload may be stored as JSON or as an object with a `data` field
    let payload: any = {};
    if (entry.payload && typeof entry.payload === 'object' && (entry.payload as any).data) payload = (entry.payload as any).data;
    else if (entry.payload && typeof entry.payload === 'object') payload = entry.payload as any;
    const jobId = await this.queue.enqueueCV({ jobId: `requeue-${entry.originalJobId}`, meta: {}, ...(payload ?? {}) });

    // mark as requeued
    await this.db['prisma'].dlqEntries.update({ where: { id }, data: { requeued: true, resolvedAt: new Date() } });
    return jobId;
  }

  // Refresh token admin helpers
  async listRefreshTokens(limit = 100) {
    return this.db['prisma'].refreshTokens.findMany({ orderBy: { createdAt: 'desc' }, take: limit, include: { recruiter: true } });
  }

  async revokeRefreshTokenById(id: string) {
    return this.db['prisma'].refreshTokens.update({ where: { id }, data: { revoked: true } });
  }
}
