import { Controller, Get, Param, Res, UseGuards, NotFoundException, ForbiddenException, Req, Post, UploadedFiles, UseInterceptors, Body } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';
import { S3Service } from './s3.service';
import { FilesUploadService } from './files-upload.service';
import { FilesService } from './files.service';
import { AiService } from '../ai/ai.service';
import { QueueService } from '../queue/queue.service';
import * as multer from 'multer';

@Controller('files')
export class FilesController {
  constructor(private readonly prisma: PrismaService, private readonly s3: S3Service, private readonly uploadService: FilesUploadService, private readonly queueService: QueueService, private readonly aiService: AiService, private readonly filesService: FilesService) {}

  @UseGuards(JwtGuard)
  @Get(':id')
  async get(@Param('id') id: string, @Res() res: any, @Req() req: any) {
    // id is application id
    const app = await this.prisma.applications.findUnique({ where: { id }, include: { jobOffer: true } });
    if (!app) throw new NotFoundException('Application not found');
    const url = app.cvFileUrl;
    if (!url) throw new NotFoundException('No file for application');

    // Authorization: ADMIN or owner (jobOffer.createdById) allowed
    const user = req.user as any;
    if (!user) throw new ForbiddenException('Unauthorized');
    if (user.role !== 'ADMIN') {
      const ownerId = app.jobOffer?.createdById ?? null;
      if (!ownerId || ownerId !== (user as any).sub) throw new ForbiddenException('Forbidden');
    }

    // If the URL points to S3 (s3://bucket/key or bare key when S3 configured), return presigned URL
    if (url.startsWith('s3://') || (process.env.S3_BUCKET && !url.startsWith('http'))) {
      try {
        // normalize key
        let key = url;
        if (key.startsWith('s3://')) key = key.replace(/^s3:\/\/[A-Za-z0-9._-]+\//, '');
        // if user stored only a key, keep as-is
        const signed = await this.s3.getPresignedUrl(key);
        return res.json({ url: signed });
      } catch (e) {
        throw new NotFoundException('Failed to generate presigned url');
      }
    }

    // If it's a remote URL, proxy/stream it
    if (url.startsWith('http://') || url.startsWith('https://')) {
      try {
        const resp = await axios.get(url, { responseType: 'stream', timeout: 20000 });
        // forward content-type and disposition if present
        if (resp.headers['content-type']) res.setHeader('Content-Type', resp.headers['content-type']);
        if (resp.headers['content-disposition']) res.setHeader('Content-Disposition', resp.headers['content-disposition']);
        resp.data.pipe(res);
        return;
      } catch (e) {
        throw new NotFoundException('Failed to fetch file');
      }
    }

    // Else, treat as local path
    return res.sendFile(url, { root: process.cwd() });
  }

  @UseGuards(JwtGuard)
  @Post('upload-cv')
  @UseInterceptors(FilesInterceptor('files', 10)) // Max 10 fichiers
  async uploadCv(@UploadedFiles() files: multer.File[], @Body() body: { jobOfferId?: string }) {
    const jobOfferId = body.jobOfferId || null;
    const results: { file: string; jobId: string | undefined; candidateName?: { firstName: string | null; lastName: string | null } }[] = [];

    for (const file of files) {
      // If a candidateId is provided, upload CV to Cloudinary and associate with candidate
      let fileUrl: string | null = null;
      if ((body as any)?.candidateId) {
        try {
          const resp = await this.filesService.uploadCvFromBuffer((body as any).candidateId, file.buffer, file.originalname);
          fileUrl = resp.url;
        } catch (e) {
          console.warn('Cloudinary upload failed, falling back to local storage', e);
        }
      }

      // Fallback: store locally if Cloudinary not used or failed
      if (!fileUrl) {
        const fs = require('fs');
        const path = require('path');
        const uploadDir = path.join(process.cwd(), 'uploads');
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        const localPath = path.join(uploadDir, `cv-${Date.now()}-${Math.random().toString(36).substring(2)}-${file.originalname}`);
        fs.writeFileSync(localPath, file.buffer);
        fileUrl = localPath;
      }

      // Quick text extraction for immediate name extraction
      let extractedText = '';
      let candidateName: { firstName: string | null; lastName: string | null } = { firstName: null, lastName: null };

      try {
        // Extract text from file buffer (already have it)
        const buffer = file.buffer;
        const header = buffer.slice(0, 4);

        if (header[0] === 0xff || header.toString('utf8').startsWith('\u0089PNG')) {
          // OCR for images
          const { createWorker } = await import('tesseract.js');
          const worker: any = await (createWorker as any)({ logger: (m: any) => console.debug(`tesseract: ${m.status}`) });
          await worker.load();
          if (typeof worker.loadLanguage === 'function') await worker.loadLanguage('eng');
          if (typeof worker.initialize === 'function') await worker.initialize('eng');
          const { data: ocrData } = await worker.recognize(buffer);
          extractedText = ocrData.text;
          await worker.terminate();
        } else {
          // Extract text from PDF/DOC
          extractedText = await this.queueService.extractTextFromBuffer(buffer);
        }

        // Extract candidate name immediately
        if (extractedText.length > 10) {
          candidateName = await this.aiService.extractCandidateName(extractedText);
        }
      } catch (err: any) {
        console.warn(`Quick extraction failed for ${file.originalname}: ${err?.message ?? err}`);
      }

      // Enqueue pour traitement IA complet
      const jobId = await this.queueService.enqueueCV({
        jobId: null,
        meta: { subject: `Uploaded CV: ${file.originalname}`, attachments: [{ url: fileUrl, filename: file.originalname }] },
        payload: { message: { 'stripped-text': extractedText } },
        jobOffer: jobOfferId ? { id: jobOfferId } : null,
      });

      results.push({
        file: file.originalname,
        jobId,
        candidateName: candidateName.firstName || candidateName.lastName ? candidateName : undefined
      });
    }

    return { message: 'CVs uploaded and queued for processing', results };
  }
}
