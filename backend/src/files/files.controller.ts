import { Controller, Get, Param, Res, UseGuards, NotFoundException, ForbiddenException, Req } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { PrismaService } from '../prisma/prisma.service';
import axios from 'axios';
import { S3Service } from './s3.service';

@Controller('files')
export class FilesController {
  constructor(private readonly prisma: PrismaService, private readonly s3: S3Service) {}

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
}
