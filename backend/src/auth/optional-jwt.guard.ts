import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
    constructor(private readonly auth: AuthService) { }

    canActivate(context: ExecutionContext): boolean {
        const req = context.switchToHttp().getRequest();
        const authHeader = req.headers?.authorization ?? '';

        // If no token or invalid format, we just continue without user
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return true;
        }

        const token = authHeader.split(' ')[1];

        // Attempt verification, if it fails/returns null, just ignore
        const payload = this.auth.verifyToken(token);
        if (payload) {
            req.user = payload;
        }

        return true;
    }
}
