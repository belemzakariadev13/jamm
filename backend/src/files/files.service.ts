import { Injectable, Logger } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);
  constructor(private readonly cloudinary: CloudinaryService, private readonly prisma: PrismaService) {}

  async uploadCvFromBuffer(candidateId: string, buffer: Buffer, filename: string) {
    this.logger.log(`Uploading CV for candidate ${candidateId}`);
    const resp = await this.cloudinary.uploadFromBuffer(buffer, filename, { folder: 'gaya/cvs', resource_type: 'auto' });

    // Save to DB candidate
    await this.prisma.candidates.update({ where: { id: candidateId }, data: { cvCloudinaryId: resp.public_id, cvUrl: resp.secure_url } });

    return { public_id: resp.public_id, url: resp.secure_url };
  }

  async uploadCvFromUrl(candidateId: string, url: string) {
    const resp = await this.cloudinary.uploadFromUrl(url, { folder: 'gaya/cvs', resource_type: 'auto' });
    await this.prisma.candidates.update({ where: { id: candidateId }, data: { cvCloudinaryId: resp.public_id, cvUrl: resp.secure_url } });
    return { public_id: resp.public_id, url: resp.secure_url };
  }
}