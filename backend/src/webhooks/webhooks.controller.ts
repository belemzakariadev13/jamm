import { Controller, Post, Body, Headers, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { WebhooksService } from './webhooks.service';
import { RateLimitGuard } from '../common/rate-limit.guard';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @UseGuards(RateLimitGuard)
  @Post('mailgun')
  @HttpCode(HttpStatus.ACCEPTED)
  async mailgun(@Body() payload: any, @Headers() headers: any) {
    // Minimal validation
    const subject = payload?.message?.headers?.subject || payload?.subject || 'UNKNOWN';
    const attachments = payload?.message?.attachments || [];

    const result = await this.webhooksService.handleMailgun(payload, { subject, attachments, headers });
    return { status: 'accepted', jobId: result.jobId };
  }
}
