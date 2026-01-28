import { CanActivate, ExecutionContext, Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private svc = new RateLimitService();
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    // use IP as key; consider message-id or sender in future
    const key = req.ip || req.headers['x-forwarded-for'] || 'unknown';
    const ok = await this.svc.allow(key);
    if (!ok) throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    return true;
  }
}
