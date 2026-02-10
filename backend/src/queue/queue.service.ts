import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker, Job } from 'bullmq';
import IORedis from 'ioredis';
import { AiService } from '../ai/ai.service';
import { DbService } from '../db/db.service';
import { MetricsService } from '../metrics/metrics.service';
import { CloudinaryService } from '../files/cloudinary.service';
import { writeFile } from 'fs/promises';
import axios from 'axios';
// import pdfParse from 'pdf-parse'; // Removed problematic import
import mammoth from 'mammoth';
import { randomUUID } from 'crypto';

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private queue: Queue;
  private dlqQueue: Queue;
  private worker: Worker;
  private connection: any;
  private readonly logger = new Logger(QueueService.name);
  constructor(private readonly aiService: AiService, private readonly dbService: DbService, private readonly metricsService?: MetricsService, private readonly cloudinary?: CloudinaryService) {
    // metricsService and cloudinary are optional (tests / OPENAPI_MODE may omit them)
  }

  // Expose DLQ queue for admin UIs / inspection
  getDlqQueue() {
    return this.dlqQueue;
  }

  // Expose the underlying queue for admin UIs (bull-board)
  getBullQueue() {
    return this.queue;
  }

  onModuleInit() {
    if (process.env.OPENAPI_MODE === 'true') {
      this.logger.log('OPENAPI_MODE=true — skipping queue/bull connections and worker creation');
      return;
    }

    const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';
    // Use plain connection options to satisfy bullmq requirements
    const connectionOptions = { url: redisUrl, maxRetriesPerRequest: null };
    this.connection = connectionOptions;
    this.queue = new Queue('cv-processing', { connection: connectionOptions });
    this.dlqQueue = new Queue('cv-processing-dlq', { connection: connectionOptions });

    // Job retry/backoff defaults (configurable via env)
    const defaultAttempts = Number(process.env.CV_JOB_ATTEMPTS ?? 3);
    const defaultBackoffMs = Number(process.env.CV_JOB_BACKOFF_MS ?? 5000);

    this.worker = new Worker(
      'cv-processing',
      async (job: Job) => {
        this.logger.log(`Processing job ${job.id}`);
        await this.processJob(job.data);
      },
      { connection: this.connection },
    );

    this.worker.on('failed', async (job, err) => {
      try {
        const attempts = (job?.opts?.attempts as number) ?? defaultAttempts;
        const attemptsMade = job?.attemptsMade ?? 0;
        this.logger.error(`Job ${job?.id} failed (attemptsMade=${attemptsMade}/${attempts}): ${String(err?.message ?? err)}`);
        // If job reached max attempts, move it to DLQ
        if (attemptsMade >= attempts) {
          this.logger.warn(`Job ${job?.id} reached max attempts, moving to DLQ`);
          if (job && typeof job.id !== 'undefined') {
            await this.moveToDlq(job.id as string, job.data, String(err?.message ?? err), attemptsMade);
          } else {
            // fallback identifier
            await this.moveToDlq(`unknown-${Date.now()}`, job?.data ?? null, String(err?.message ?? err), attemptsMade);
          }
        }
      } catch (e) {
        this.logger.error('Error handling failed job', e as any);
      }
    });
  }

  async downloadAttachmentToBuffer(url: string) {
    try {
      if (url.startsWith('s3://')) {
        // Handle S3 URLs
        const s3UrlMatch = url.match(/^s3:\/\/([^\/]+)\/(.+)$/);
        if (!s3UrlMatch) throw new Error('Invalid S3 URL format');
        const [, bucket, key] = s3UrlMatch;
        // Assuming S3Service is available, but since it's not injected, we need to handle differently
        // For now, assume S3 is configured and use AWS SDK directly
        const awsS3 = require('@aws-sdk/client-s3');
        const client = new awsS3.S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' });
        const cmd = new awsS3.GetObjectCommand({ Bucket: bucket, Key: key });
        const response = await client.send(cmd);
        return Buffer.from(await response.Body.transformToByteArray());
      } else if (url.startsWith('http://') || url.startsWith('https://')) {
        const resp = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 });
        return Buffer.from(resp.data);
      } else {
        // Assume local file path
        const fs = require('fs');
        return fs.readFileSync(url);
      }
    } catch (err: any) {
      this.logger.warn(`downloadAttachmentToBuffer failed for ${url}: ${err?.message ?? err}`);
      return null;
    }
  }

  // Move a failed job to the DLQ with metadata; extracted to allow unit testing
  async moveToDlq(originalJobId: string, data: any, failedReason: string | null, attemptsMade: number) {
    const payload = {
      originalJobId,
      data,
      failedReason: failedReason ?? null,
      attemptsMade,
      movedAt: new Date().toISOString(),
    };
    this.logger.warn(`Adding job ${originalJobId} to DLQ: attempts=${attemptsMade} reason=${failedReason}`);

    // persist DLQ metadata to DB for auditing
    try {
      await (this as any).dbService.createDlqEntry(originalJobId, payload, failedReason, attemptsMade);
    } catch (e) {
      this.logger.error('Failed to persist DLQ entry to DB', e as any);
    }

    return this.dlqQueue.add('dlq', payload);
  }

  async extractTextFromBuffer(buffer: Buffer) {
    // Lightweight detection to avoid ESM issues in test env: check PDF header or DOCX magic bytes
    const header = buffer.slice(0, 4).toString('utf8');
    if (header === '%PDF') {
      // Use pdftotext command line tool instead of problematic pdf-parse library
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      const fs = require('fs');
      const path = require('path');
      const os = require('os');

      // Create temporary file
      const tempDir = os.tmpdir();
      const tempFileName = `pdf_${randomUUID()}.pdf`;
      const tempFilePath = path.join(tempDir, tempFileName);

      try {
        // Write buffer to temporary file
        fs.writeFileSync(tempFilePath, buffer);

        // Extract text using pdftotext
        const outputFilePath = path.join(tempDir, `text_${randomUUID()}.txt`);
        await execAsync(`pdftotext -layout "${tempFilePath}" "${outputFilePath}"`);

        // Read extracted text
        const extractedText = fs.readFileSync(outputFilePath, 'utf8');

        // Clean up temporary files
        fs.unlinkSync(tempFilePath);
        fs.unlinkSync(outputFilePath);

        return extractedText;
      } catch (error) {
        console.error('Error extracting PDF text:', error);
        // Try fallback using pdf-parse on the buffer before failing
        try {
          const pdfParse = require('pdf-parse');
          const parsed = await pdfParse(buffer);
          if (parsed && parsed.text && parsed.text.length > 0) {
            // Clean up temporary files
            try { if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath); } catch (_) {}
            return parsed.text;
          }
        } catch (pdfErr) {
          console.error('pdf-parse fallback failed:', pdfErr?.message ?? pdfErr);
        }

        // Clean up temporary files in case of error
        try {
          if (fs.existsSync(tempFilePath)) fs.unlinkSync(tempFilePath);
        } catch (cleanupError) {
          console.error('Error cleaning up temp file:', cleanupError);
        }
        // Don't throw to allow graceful DLQ handling; return empty string
        return '';
      }
    }

    // DOCX files are zip archives starting with PK\x03\x04
    if (buffer.slice(0, 4).toString('binary') === 'PK\u0003\u0004') {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }

    // fallback: try to decode as utf-8 text
    return buffer.toString('utf8');
  }

  async processJob(data: any) {
    const jobId = data.jobId ?? randomUUID();
    let extractedText = '';
    // Declare candidateName at function level for broader scope
    let candidateName: { firstName: string | null; lastName: string | null } = { firstName: null, lastName: null };
    // Buffer for attachment download is declared here so later image extraction can access it
    let buffer: Buffer | null = null;

    console.log(`processJob start ${jobId}, dbService present=${!!(this as any).dbService}`);
    this.logger.log(`Starting processJob ${jobId}`);

    try {
      // Special job: generate a job document PDF and extract skills
      if (data?.type === 'generate_job_doc') {
        const jobOfferId = data.jobOfferId ?? data.jobId;
        if (!jobOfferId) throw new Error('Missing jobOfferId for generate_job_doc');
        this.logger.log(`Generating job document for jobOffer ${jobOfferId}`);

        const jobOffer = await (this as any).dbService.getJobOfferById(jobOfferId);
        if (!jobOffer) throw new Error('Job offer not found');

        // Extract key skills and persist
        const skills = await this.aiService.extractKeySkills(jobOffer.rawDescription ?? jobOffer.requirements ?? '', 4);
        if (skills && skills.length > 0) {
          await (this as any).dbService.createJobSkills(jobOfferId, skills);
        }

        // Generate HTML and render to PDF
        const html = await this.aiService.generateJobDocument(jobOffer);
        try {
          const puppeteer = require('puppeteer');
          const browser = await puppeteer.launch({ args: ['--no-sandbox', '--disable-setuid-sandbox'], headless: 'new' });
          const page = await browser.newPage();
          await page.setContent(html, { waitUntil: 'networkidle0' });
          const pdfBuffer = await page.pdf({ format: 'A4', printBackground: true });
          await browser.close();

          // Upload PDF to Cloudinary if configured
          if ((this as any).cloudinary) {
            const resp = await (this as any).cloudinary.uploadFromBuffer(pdfBuffer, `job_${jobOfferId}_doc.pdf`, { folder: 'gaya/job_docs', resource_type: 'raw' });
            await (this as any).dbService.setJobPublishPdf(jobOfferId, resp.secure_url, resp.public_id);
            this.logger.log(`Generated and uploaded PDF for job ${jobOfferId}: ${resp.secure_url}`);
          } else {
            // Fallback: write to tmp for manual retrieval
            const fs = require('fs');
            const outPath = `./tmp/job_doc_${jobOfferId}.pdf`;
            fs.writeFileSync(outPath, pdfBuffer);
            await (this as any).dbService.setJobPublishPdf(jobOfferId, outPath, null);
            this.logger.log(`Generated PDF written to ${outPath} for job ${jobOfferId}`);
          }
        } catch (e) {
          this.logger.error('PDF generation/upload failed: ' + String(e));
          throw e;
        }

        // done
        return;
      }

      const attachments = data.payload?.message?.attachments ?? data.meta?.attachments ?? [];
      if (attachments.length > 0) {
        // take first attachment
        const first = attachments[0];
        const url = first.url;
        this.logger.log(`Downloading attachment ${url} for job ${jobId}`);
        buffer = await this.downloadAttachmentToBuffer(url);

        if (!buffer || buffer.length === 0) {
          this.logger.warn(`Attachment download failed or empty for job ${jobId}, falling back to email body text.`);
          extractedText = data.payload?.message?.['stripped-text'] ?? '';
        } else {
          // OCR for images
          const header = buffer.slice(0, 4);
          const isImage = header[0] === 0xff || header.toString('utf8').startsWith('\u0089PNG');
          if (isImage) {
            // Use Tesseract to OCR images
            const { createWorker } = await import('tesseract.js');
            const worker: any = await (createWorker as any)({ logger: (m: any) => this.logger.debug(`tesseract: ${m.status}`) });
            await worker.load();
            // newer tesseract typings have different method names; use any to be resilient
            if (typeof worker.loadLanguage === 'function') await worker.loadLanguage('eng');
            if (typeof worker.initialize === 'function') await worker.initialize('eng');
            if (typeof worker.reinitialize === 'function') await worker.reinitialize('eng');
            const { data: ocrData } = await worker.recognize(buffer);
            extractedText = ocrData.text;
            await worker.terminate();
          } else {
            extractedText = await this.extractTextFromBuffer(buffer);
          }
        }

        this.logger.log(`Extraction done for job ${jobId} (length=${extractedText.length})`);

        // Quick name extraction for immediate display
        if (extractedText.length > 10) { // Only if we have meaningful text
          try {
            candidateName = await this.aiService.extractCandidateName(extractedText);
            this.logger.log(`Name extracted for job ${jobId}: ${candidateName.firstName} ${candidateName.lastName}`);
          } catch (err: any) {
            this.logger.warn(`Name extraction failed for job ${jobId}: ${err?.message ?? err}`);
          }
        }
      } else {
        extractedText = data.payload?.message?.['stripped-text'] ?? '';
      }

      const start = Date.now();
      // Call AI scoring with extracted CV text
      const aiResult = await this.aiService.score({
        application_id: jobId,
        job_offer: data.jobOffer ?? {},
        cv: { text: extractedText, filename: attachments[0]?.filename ?? 'unknown' },
        metadata: data.meta ?? {},
      });
      const aiDuration = Date.now() - start;

      // Summarize CV/email text and attach to aiResult.summary (async but done inline for now)
      try {
        const summary = await (this as any).aiService.summarize(extractedText);
        if (summary && summary.length > 0) {
          aiResult.summary = summary;
        }
      } catch (e) {
        this.logger.warn('Summarization failed: ' + (e as any).message);
      }

      // Metrics: observe duration and increment processed
      try {
        const metrics: any = this.metricsService ?? (this as any).metricsService;
        if (metrics) {
          metrics.jobDurationSeconds.observe(aiDuration / 1000);
          metrics.jobsProcessed.inc();
        }
      } catch (e) {
        this.logger.debug('Metrics update failed', (e as any).message);
      }

      // Persist to DB
      const extractedEmail = aiResult?.extracted?.email ?? null;
      // Use quick name extraction for immediate display, fallback to AI result
      const candidateData = {
        firstName: candidateName.firstName ?? aiResult?.extracted?.first_name ?? aiResult?.extracted?.firstName ?? null,
        lastName: candidateName.lastName ?? aiResult?.extracted?.last_name ?? aiResult?.extracted?.lastName ?? null,
        email: extractedEmail,
        phone: aiResult?.extracted?.phone ?? null,
        totalExperienceYears: aiResult?.extracted?.total_experience_years ?? aiResult?.extracted?.totalExperienceYears ?? null,
      };
      const candidate = await (this as any).dbService.upsertCandidateByEmail(extractedEmail, candidateData);

      const application = await (this as any).dbService.createApplication({
        jobOfferId: data.jobOffer?.id ?? null,
        candidateId: candidate.id,
        cvFileUrl: attachments[0]?.url ?? null,
        emailBody: data.payload?.message?.['stripped-text'] ?? null,
        score: aiResult?.score ?? null,
        aiAnalysisReport: aiResult,
      });

      await (this as any).dbService.createAnalysisLog(application.id, 'AI_SCORING', null, aiDuration);

      // Log persisted ids for debugging and ensure persisted keys are always present (use null when missing)
      this.logger.log(`Persisted candidate id: ${candidate?.id ?? 'null'}, application id: ${application?.id ?? 'null'}`);

      // Optional: extract images from CV and persist them (uploads to Cloudinary if configured)
      try {
        if (process.env.ENABLE_CV_IMAGE_EXTRACTION === 'true' && buffer) {
          const images: any[] = await this.extractImagesFromBuffer(buffer);
          if (images && images.length > 0) {
            for (const img of images) {
              try {
                await (this as any).dbService.createCvImage(application.id, { url: img.url, width: img.width ?? null, height: img.height ?? null, isFace: img.is_face ?? false, filename: img.filename ?? null });
              } catch (e) {
                this.logger.warn('Failed to persist cv image: ' + (e as any).message);
              }
            }
            this.logger.log(`Extracted and persisted ${images.length} images for application ${application.id}`);
          }
        }
      } catch (err: any) {
        this.logger.warn(`Image extraction failed for job ${jobId}: ${err?.message ?? err}`);
      }

      const outPath = `./tmp/ai_result_${jobId}.json`;
      const persisted = { candidateId: candidate?.id ?? null, applicationId: application?.id ?? null };
      this.logger.debug(`Writing ai_result with persisted: ${JSON.stringify(persisted)}`);
      await writeFile(outPath, JSON.stringify({ jobId, aiResult, jobData: data, persisted }, null, 2), 'utf8');
      this.logger.log(`AI result written to ${outPath}`);
    } catch (err: any) {
      this.logger.error(`processJob failed for ${jobId}: ${err?.message ?? err}`);
      // Persist failure log
      try {
        await (this as any).dbService.createAnalysisLog(null, 'FAILED', String(err?.message ?? err), 0);
      } catch (e) {
        this.logger.error('Failed to write analysis log for failure', e as any);
      }
      throw err;
    }
  }

  // Extract images from a CV buffer by invoking the Python extraction script
  async extractImagesFromBuffer(buffer: Buffer) {
    if (process.env.ENABLE_CV_IMAGE_EXTRACTION !== 'true') return [];
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { spawnSync } = require('child_process');
    const inFile = path.join(os.tmpdir(), `cv_images_${randomUUID()}.pdf`);
    fs.writeFileSync(inFile, buffer);

    const pythonPath = process.env.PYTHON_EXECUTABLE || 'python3';
    const scriptPath = path.join(process.cwd(), 'scripts', 'extract_cv_images.py');
    const args = [scriptPath, '--input', inFile, '--json-output'];
    if (process.env.CV_IMAGE_MIN_WIDTH) args.push('--min-width', String(process.env.CV_IMAGE_MIN_WIDTH));
    if (process.env.CV_IMAGE_MIN_HEIGHT) args.push('--min-height', String(process.env.CV_IMAGE_MIN_HEIGHT));
    if (process.env.CV_FILTER_FACE_DETECTION === 'true') args.push('--face-detection');

    this.logger.log(`Running image extraction script: ${pythonPath} ${args.join(' ')}`);
    const res = spawnSync(pythonPath, args, { env: process.env, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(`Image extraction script failed: ${res.stderr || 'unknown error'}`);
    }
    const out = (res.stdout || '').trim();
    if (!out) return [];
    try {
      const parsed = JSON.parse(out);
      return parsed;
    } catch (e) {
      throw new Error('Failed to parse image extraction script output: ' + e);
    }
  }

  async enqueueCV(data: any) {
    const attempts = Number(process.env.CV_JOB_ATTEMPTS ?? 3);
    const backoffMs = Number(process.env.CV_JOB_BACKOFF_MS ?? 5000);
    const job = await this.queue.add('process-cv', data, {
      attempts,
      backoff: { type: 'exponential', delay: backoffMs },
      removeOnComplete: true,
      removeOnFail: false,
    });
    this.logger.log(`Enqueued job ${job.id} (attempts=${attempts}, backoffMs=${backoffMs})`);
    try { const { LoggerService } = require('../common/logger.service'); LoggerService.info('job_enqueued', { jobId: job.id, attempts, backoffMs }); } catch(_) {}
    return job.id;
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
    if (this.connection && typeof (this.connection as any).quit === 'function') {
      await (this.connection as any).quit();
    }
  }
}
