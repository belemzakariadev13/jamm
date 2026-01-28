import IORedis from 'ioredis';
import { Logger } from '@nestjs/common';

export class RateLimitService {
  private readonly logger = new Logger(RateLimitService.name);
  private redis: any = null;
  private memory = new Map<string, { count: number; expiresAt: number }>();
  private max: number;
  private windowMs: number;

  constructor() {
    this.max = Number(process.env.WEBHOOK_RATE_LIMIT_MAX ?? 60);
    this.windowMs = Number(process.env.WEBHOOK_RATE_LIMIT_WINDOW_MS ?? 60_000);
    const url = process.env.REDIS_URL;
    if (url) {
      try {
        this.redis = new IORedis(url);
      } catch (e) {
        this.logger.warn('Failed to init Redis for RateLimitService, falling back to memory');
      }
    }
  }

  async allow(key: string) {
    if (this.redis) {
      try {
        const now = Date.now();
        const windowKey = `ratelimit:${key}:${Math.floor(now / this.windowMs)}`;
        const val = await this.redis.incr(windowKey);
        if (val === 1) await this.redis.pexpire(windowKey, this.windowMs);
        const allow = val <= this.max;
        if (!allow) this.logger.warn(`Rate limit exceeded for ${key} (${val} > ${this.max})`);
        return allow;
      } catch (e) {
        this.logger.error('Redis rate limit error, allowing request', e as any);
        return true; // fail open
      }
    }

    // memory fallback
    const now = Date.now();
    const entry = this.memory.get(key);
    if (!entry || entry.expiresAt < now) {
      this.memory.set(key, { count: 1, expiresAt: now + this.windowMs });
      return true;
    }
    entry.count += 1;
    this.memory.set(key, entry);
    const allow = entry.count <= this.max;
    if (!allow) this.logger.warn(`Memory rate limit exceeded for ${key} (${entry.count} > ${this.max})`);
    return allow;
  }
}
