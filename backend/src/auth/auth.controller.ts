import { Controller, Post, Body, Get, Put, Delete, UseGuards, Request, Param, Req, Res, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }, @Res({ passthrough: true }) res: any) {
    const result = await this.auth.login(body.email, body.password);
    // set refresh token in HttpOnly cookie (rotate/secure attributes)
    try {
      const expires = new Date(Date.now() + this.auth.getRefreshExpiresMs());
      res.cookie('gaya_refresh_token', result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/refresh', expires });
    } catch (e) {
      // ignore if cookie cannot be set
    }
    // For backward compatibility return accessToken and recruiter; omit refreshToken in body (it's in cookie)
    return { accessToken: result.accessToken, recruiter: result.recruiter };
  }

  @Post('refresh')
  async refresh(@Body() body: { refreshToken?: string }, @Req() req: any, @Res({ passthrough: true }) res: any) {
    // prefer cookie if present
    const token = body?.refreshToken || req.cookies?.gaya_refresh_token || (req.headers?.cookie || '').split(';').map((c: string) => c.trim()).find((c: string) => c.startsWith('gaya_refresh_token='))?.split('=')[1];
    if (!token) throw new UnauthorizedException('No refresh token provided');

    const result = await this.auth.refresh(token);
    // set rotated refresh token as cookie
    try {
      const expires = new Date(Date.now() + this.auth.getRefreshExpiresMs());
      res.cookie('gaya_refresh_token', result.refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/auth/refresh', expires });
    } catch (e) {}

    // Return only accessToken in body, refresh stored in cookie
    return { accessToken: result.accessToken };
  }

  @Post('logout')
  async logout(@Body() body: { refreshToken?: string }, @Req() req: any, @Res({ passthrough: true }) res: any) {
    const token = body?.refreshToken || req.cookies?.gaya_refresh_token || (req.headers?.cookie || '').split(';').map((c: string) => c.trim()).find((c: string) => c.startsWith('gaya_refresh_token='))?.split('=')[1];
    let ok = false;
    if (token) ok = await this.auth.revoke(token);
    // clear cookie
    try { res.clearCookie('gaya_refresh_token', { path: '/api/auth/refresh' }); } catch (e) {}
    return { revoked: ok };
  }

  @UseGuards(JwtGuard)
  @Get('me')
  async me(@Request() req: any) {
    return this.auth.getCurrentUser(req.user.sub);
  }

  @UseGuards(JwtGuard)
  @Put('profile')
  async updateProfile(@Request() req: any, @Body() body: { responsible?: string; currentPassword?: string; newPassword?: string }) {
    return this.auth.updateProfile(req.user.sub, body);
  }

  @UseGuards(JwtGuard)
  @Get('recruiter-emails')
  async getRecruiterEmails(@Request() req: any) {
    return this.auth.getRecruiterEmails(req.user.sub);
  }

  @UseGuards(JwtGuard)
  @Post('recruiter-emails')
  async addRecruiterEmail(@Request() req: any, @Body() body: { email: string; label?: string }) {
    return this.auth.addRecruiterEmail(req.user.sub, body.email, body.label);
  }

  @UseGuards(JwtGuard)
  @Put('recruiter-emails/:id')
  async updateRecruiterEmail(@Request() req: any, @Param('id') emailId: string, @Body() body: { email?: string; label?: string; isPrimary?: boolean }) {
    return this.auth.updateRecruiterEmail(req.user.sub, emailId, body);
  }

  @UseGuards(JwtGuard)
  @Delete('recruiter-emails/:id')
  async deleteRecruiterEmail(@Request() req: any, @Param('id') emailId: string) {
    return this.auth.deleteRecruiterEmail(req.user.sub, emailId);
  }

  @Post('forgot-password')
  async forgotPassword(@Body() body: { email: string }) {
    return this.auth.forgotPassword(body.email);
  }
}
