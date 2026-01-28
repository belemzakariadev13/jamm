import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  health() {
    return {
      status: 'ok',
      now: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}
