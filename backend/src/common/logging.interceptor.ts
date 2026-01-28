import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { LoggerService } from './logger.service';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const res = context.switchToHttp().getResponse();
    const start = Date.now();
    const id = (req as any).correlationId ?? 'unknown';
    const method = req.method;
    const url = req.url;

    LoggerService.info('request_start', { method, url, correlationId: id });

    return next.handle().pipe(
      tap(() => {
        const duration = Date.now() - start;
        LoggerService.info('request_end', { method, url, duration, status: res.statusCode, correlationId: id });
      }),
    );
  }
}
