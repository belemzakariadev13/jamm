import { Controller, Post, Body, Get, Put, Delete, UseGuards, Request, Param } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return this.auth.login(body.email, body.password);
  }

  @Post('refresh')
  async refresh(@Body() body: { refreshToken: string }) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  async logout(@Body() body: { refreshToken: string }) {
    const ok = await this.auth.revoke(body.refreshToken);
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
