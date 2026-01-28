import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';

@Injectable()
export class BasicAuthGuard implements CanActivate {
  constructor(private readonly jwtGuard?: JwtGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = process.env.BULL_BOARD_USER;
    const pass = process.env.BULL_BOARD_PASS;
    if (!user || !pass) return true;

    // Allow if Bearer JWT is valid AND role is ADMIN
    const authHeader = req.headers?.authorization ?? '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.split(' ')[1];
        const jwt = require('jsonwebtoken');
        const payload = jwt.verify(token, process.env.JWT_SECRET ?? 'dev_secret_change_me');
        if (payload && (payload as any).role === 'ADMIN') {
          req.user = payload;
          return true;
        }
      } catch (e) {
        // fall back to basic
      }
    }

    const auth = req.headers?.authorization;
    if (!auth || !auth.startsWith('Basic ')) return false;
    const creds = Buffer.from(auth.split(' ')[1], 'base64').toString('utf8');
    const [u, p] = creds.split(':');
    const ok = u === user && p === pass;
    if (ok) {
      // set a minimal user payload for RolesGuard
      req.user = { role: 'ADMIN', email: u };
    }
    return ok;
  }
}
