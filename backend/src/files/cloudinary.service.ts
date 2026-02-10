import { Injectable, Logger } from '@nestjs/common';
import { v2 as cloudinary, UploadApiOptions, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor() {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
      secure: true,
    });
  }

  async uploadFromBuffer(buffer: Buffer, filename: string, opts?: UploadApiOptions): Promise<UploadApiResponse> {
    // Cloudinary's upload API expects a Stream or base64 string; use upload_stream for buffers
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        opts ?? { folder: 'gaya/uploads' },
        (error, result) => {
          if (error) return reject(error);
          resolve(result as UploadApiResponse);
        },
      );

      uploadStream.end(buffer);
    });
  }

  async uploadFromUrl(url: string, opts?: UploadApiOptions): Promise<UploadApiResponse> {
    return cloudinary.uploader.upload(url, opts ?? { folder: 'gaya/uploads' });
  }

  async destroy(publicId: string, opts?: { resource_type?: string }) {
    return cloudinary.uploader.destroy(publicId, opts);
  }
}
