import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader = req.headers?.authorization ?? '';
    if (!authHeader.startsWith('Bearer ')) return false;
    const token = authHeader.split(' ')[1];
    const payload = this.auth.verifyToken(token);
    if (!payload) return false;
    req.user = payload;
    return true;
  }
}
