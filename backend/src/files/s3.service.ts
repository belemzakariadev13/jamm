import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class S3Service {
  private readonly logger = new Logger(S3Service.name);
  private client: any | null = null;
  private bucket: string | undefined = process.env.S3_BUCKET;
  private GetObjectCommand: any = null;
  private PutObjectCommand: any = null;
  private getSignedUrl: any = null;

  constructor() {
    if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY || !this.bucket) {
      this.logger.log('S3Service not configured (missing AWS creds or S3_BUCKET)');
      return;
    }

    // try to require AWS SDK dynamically so app can run even when sdk isn't installed
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const awsS3 = require('@aws-sdk/client-s3');
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const presigner = require('@aws-sdk/s3-request-presigner');
      this.GetObjectCommand = awsS3.GetObjectCommand;
      this.PutObjectCommand = awsS3.PutObjectCommand;
      this.getSignedUrl = presigner.getSignedUrl;
      this.client = new awsS3.S3Client({ region: process.env.AWS_REGION ?? 'us-east-1' });
      this.logger.log('S3Service initialized (AWS SDK loaded)');
    } catch (err) {
      this.logger.warn('S3Service disabled: AWS SDK not installed');
      this.client = null;
    }
  }

  async uploadBuffer(buffer: Buffer, key: string, contentType?: string): Promise<string> {
    if (!this.client || !this.bucket || !this.PutObjectCommand) throw new Error('S3 not configured');
    const cmd = new this.PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    });
    await this.client.send(cmd);
    return `s3://${this.bucket}/${key}`;
  }

  async downloadBuffer(key: string): Promise<Buffer> {
    if (!this.client || !this.bucket || !this.GetObjectCommand) throw new Error('S3 not configured');
    const cmd = new this.GetObjectCommand({ Bucket: this.bucket, Key: key });
    const response = await this.client.send(cmd);
    return Buffer.from(await response.Body.transformToByteArray());
  }

  async getPresignedUrl(key: string, expiresSeconds = Number(process.env.S3_PRESIGN_EXPIRES ?? 3600)) {
    if (!this.client || !this.bucket || !this.GetObjectCommand || !this.getSignedUrl) throw new Error('S3 not configured');
    const cmd = new this.GetObjectCommand({ Bucket: this.bucket, Key: key });
    return this.getSignedUrl(this.client, cmd, { expiresIn: expiresSeconds });
  }
}
