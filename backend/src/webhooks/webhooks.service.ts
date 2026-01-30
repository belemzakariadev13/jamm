import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { writeFile, mkdir } from 'fs/promises';
import { randomUUID, createHmac } from 'crypto';
import { QueueService } from '../queue/queue.service';
import { DbService } from '../db/db.service';

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(private readonly queueService: QueueService, private readonly dbService: DbService) {}

  verifyMailgunSignature(signatureObj: any) {
    // signatureObj expected shape: { timestamp, token, signature }
    const key = process.env.MAILGUN_API_KEY_TEST ?? process.env.MAILGUN_API_KEY;
    if (!key) {
      this.logger.warn('No MAILGUN_API_KEY configured — skipping Mailgun signature validation');
      return true;
    }

    if (!signatureObj || !signatureObj.timestamp || !signatureObj.token || !signatureObj.signature) {
      this.logger.warn('Missing Mailgun signature fields');
      return false;
    }

    const expected = createHmac('sha256', key).update(`${signatureObj.timestamp}${signatureObj.token}`).digest('hex');
    const ok = expected === signatureObj.signature;
    if (!ok) this.logger.warn(`Invalid Mailgun signature (expected ${expected} got ${signatureObj.signature})`);
    return ok;
  }

  async handleMailgun(payload: any, meta: { subject: string; attachments: any[]; headers: any }) {
    // Extract recipient email from payload (the email address the mail was sent to)
    const recipientEmail = payload?.recipient || payload?.message?.headers?.to || '';
    
    // Find job offer by recruiter email
    const jobOffer = await this.findJobOfferByRecruiterEmail(recipientEmail);
    
    if (jobOffer) {
      this.logger.log(`Found job offer ${jobOffer.id} for recruiter email ${recipientEmail}`);
      // Add job offer info to meta for processing
      (meta as any).jobOffer = jobOffer;
    } else {
      this.logger.warn(`No job offer found for recruiter email ${recipientEmail}`);
    }

    // Verify Mailgun signature if present
    const sig = payload?.signature ?? payload?.Signature ?? (meta?.headers ?? {})['x-mailgun-signature'] ?? null;
    // x-mailgun-signature may be a string; try to parse if needed
    let sigObj = sig;
    if (typeof sig === 'string') {
      try { sigObj = JSON.parse(sig); } catch (e) { sigObj = null; }
    }

    if (sigObj && !this.verifyMailgunSignature(sigObj)) {
      throw new UnauthorizedException('Invalid Mailgun signature');
    }

    // Persist raw payload to disk and return a job id
    const jobId = randomUUID();
    let outPath = '';
    try {
      const outDir = `./tmp`;
      outPath = `${outDir}/mailgun_${jobId}.json`;
      await mkdir(outDir, { recursive: true });
      await writeFile(outPath, JSON.stringify({ meta, payload }, null, 2), 'utf8');
      this.logger.log(`Saved mailgun payload to ${outPath}`);
    } catch (err) {
      this.logger.error('Failed to write mailgun payload', err as any);
    }

    // Enqueue job for CV extraction and AI scoring
    // include jobOffer if present in meta so worker can associate it
    const queueJobId = await this.queueService.enqueueCV({ jobId, meta, outPath, payload, jobOffer: (meta as any)?.jobOffer ?? null });

    return { jobId, queueJobId };
  }

  private async findJobOfferByRecruiterEmail(email: string) {
    try {
      const jobOffer = await this.dbService.findJobOfferByRecruiterEmail(email);
      
      return jobOffer;
    } catch (error) {
      this.logger.error(`Error finding job offer for email ${email}:`, error);
      return null;
    }
  }
}
