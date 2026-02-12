import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { PrismaService } from '../prisma/prisma.service';
import { DbService } from '../db/db.service';
import { randomUUID } from 'crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly jwtSecret = process.env.JWT_SECRET ?? 'dev_secret_change_me';
  private readonly jwtExpiresIn = process.env.JWT_EXPIRES_IN ?? '1h';
  private readonly refreshTokenExpiresDays = Number(process.env.REFRESH_TOKEN_DAYS ?? 30);

  getRefreshExpiresMs() {
    return this.refreshTokenExpiresDays * 24 * 60 * 60 * 1000;
  }

  constructor(private readonly prisma: PrismaService, private readonly db: DbService) {}

  async validateRecruiter(email: string, password: string): Promise<{ recruiter: any; error?: string }> {
    // Normalize inputs to avoid 401s due to leading/trailing spaces or email case
    const normalizedEmail = (email || '').trim().toLowerCase();
    const normalizedPassword = (password || '').trim();

    const recruiter = await this.prisma.recruiters.findUnique({ where: { email: normalizedEmail } });
    if (!recruiter) {
      this.logger.warn(`Login failed: email not found -> ${normalizedEmail}`);
      return { recruiter: null, error: 'email_not_found' };
    }
    // Password in DB might be hashed or plain for legacy; try both
    const stored = recruiter.passwordHash ?? '';
    const match = await bcrypt.compare(normalizedPassword, stored).catch(() => false);
    const plainMatch = stored === normalizedPassword;
    if (match || plainMatch) {
      return { recruiter };
    }
    this.logger.warn(`Login failed: invalid password for email -> ${normalizedEmail}`);
    return { recruiter: null, error: 'invalid_password' };
  }

  async login(email: string, password: string) {
    const result = await this.validateRecruiter(email, password);
    if (result.error === 'email_not_found') {
      throw new UnauthorizedException('Email not found');
    }
    if (result.error === 'invalid_password') {
      throw new UnauthorizedException('Invalid password');
    }
    if (!result.recruiter) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const recruiter = result.recruiter;
    const payload = { sub: recruiter.id, email: recruiter.email, role: recruiter.role };
    const accessToken = jwt.sign(payload, this.jwtSecret, { expiresIn: this.jwtExpiresIn });

    // Invalidate all other sessions for this user (single session per user)
    const sessionId = randomUUID();
    await this.db.revokeAllUserSessions(recruiter.id);

    // Create refresh token for this session
    const refreshToken = randomUUID();
    const expiresAt = new Date(Date.now() + this.refreshTokenExpiresDays * 24 * 60 * 60 * 1000);
    await this.db.createRefreshToken(recruiter.id, refreshToken, expiresAt, sessionId);

    return {
      accessToken,
      refreshToken,
      recruiter: { id: recruiter.id, email: recruiter.email, role: recruiter.role, responsible: recruiter.responsible },
    };
  }

  async refresh(refreshToken: string) {
    const rec = await this.db.findRefreshToken(refreshToken);
    if (!rec) throw new UnauthorizedException('Invalid refresh token');
    if (rec.revoked) throw new UnauthorizedException('Refresh token revoked');
    if (new Date(rec.expiresAt) < new Date()) throw new UnauthorizedException('Refresh token expired');

    // Rotate: revoke old token and create a new one
    await this.db.revokeRefreshToken(rec.id);

    const recruiter = await this.prisma.recruiters.findUnique({ where: { id: rec.recruiterId } });
    if (!recruiter) throw new UnauthorizedException('Invalid recruiter');

    const payload = { sub: recruiter.id, email: recruiter.email, role: recruiter.role };
    const accessToken = jwt.sign(payload, this.jwtSecret, { expiresIn: this.jwtExpiresIn });
    const newRefreshToken = randomUUID();
    const expiresAt = new Date(Date.now() + this.refreshTokenExpiresDays * 24 * 60 * 60 * 1000);
    await this.db.createRefreshToken(recruiter.id, newRefreshToken, expiresAt);

    return { accessToken, refreshToken: newRefreshToken };
  }

  async revoke(refreshToken: string) {
    const rec = await this.db.findRefreshToken(refreshToken);
    if (!rec) return false;
    await this.db.revokeRefreshToken(rec.id);
    return true;
  }

  verifyToken(token: string) {
    try {
      return jwt.verify(token, this.jwtSecret);
    } catch (e) {
      this.logger.warn('JWT verification failed', (e as Error).message);
      return null;
    }
  }

  async getCurrentUser(userId: string) {
    const recruiter = await this.prisma.recruiters.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        responsible: true,
        role: true,
        company: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        }
      }
    });
    if (!recruiter) {
      throw new UnauthorizedException('User not found');
    }
    return recruiter;
  }

  async updateProfile(userId: string, updateData: { responsible?: string; currentPassword?: string; newPassword?: string }) {
    // Vérifier que l'utilisateur existe
    const recruiter = await this.prisma.recruiters.findUnique({
      where: { id: userId }
    });

    if (!recruiter) {
      throw new UnauthorizedException('User not found');
    }

    // Vérifier le mot de passe actuel si on veut changer le mot de passe
    if (updateData.newPassword) {
      if (!updateData.currentPassword) {
        throw new UnauthorizedException('Current password is required to change password');
      }

      const isCurrentPasswordValid = await this.validateRecruiter(recruiter.email, updateData.currentPassword);
      if (isCurrentPasswordValid.error) {
        throw new UnauthorizedException('Current password is incorrect');
      }
    }

    // Préparer les données de mise à jour
    const updatePayload: any = {};

    if (updateData.responsible !== undefined) {
      updatePayload.responsible = updateData.responsible;
    }

    if (updateData.newPassword) {
      updatePayload.passwordHash = await bcrypt.hash(updateData.newPassword, 10);
    }

    // Mettre à jour l'utilisateur
    const updatedRecruiter = await this.prisma.recruiters.update({
      where: { id: userId },
      data: updatePayload,
      select: { id: true, email: true, responsible: true, role: true }
    });

    return updatedRecruiter;
  }

  async forgotPassword(email: string) {
    // Vérifier si l'email existe
    const recruiter = await this.prisma.recruiters.findUnique({
      where: { email }
    });

    // Ne pas révéler si l'email existe ou non pour des raisons de sécurité
    // Toujours retourner un message de succès

    if (recruiter) {
      // TODO: Générer un token de réinitialisation et envoyer un email
      // Pour l'instant, on simule le succès
      console.log(`Password reset requested for: ${email}`);
    }

    return { message: 'Si cet email existe dans notre système, un lien de réinitialisation vous a été envoyé.' };
  }

  async getRecruiterEmails(recruiterId: string) {
    return this.prisma.recruiterEmails.findMany({
      where: { recruiterId },
      orderBy: [
        { isPrimary: 'desc' },
        { createdAt: 'asc' }
      ]
    });
  }

  async addRecruiterEmail(recruiterId: string, email: string, label?: string) {
    // Vérifier que l'email n'existe pas déjà pour ce recruteur
    const existingEmail = await this.prisma.recruiterEmails.findUnique({
      where: {
        recruiterId_email: {
          recruiterId,
          email
        }
      }
    });

    if (existingEmail) {
      throw new Error('Cet email existe déjà pour ce recruteur');
    }

    // Si c'est le premier email, le marquer comme primaire
    const existingEmails = await this.prisma.recruiterEmails.findMany({
      where: { recruiterId }
    });

    const isPrimary = existingEmails.length === 0;

    return this.prisma.recruiterEmails.create({
      data: {
        recruiterId,
        email,
        label,
        isPrimary
      }
    });
  }

  async updateRecruiterEmail(recruiterId: string, emailId: string, updates: { email?: string; label?: string; isPrimary?: boolean }) {
    // Vérifier que l'email appartient bien au recruteur
    const existingEmail = await this.prisma.recruiterEmails.findFirst({
      where: {
        id: emailId,
        recruiterId
      }
    });

    if (!existingEmail) {
      throw new Error('Email non trouvé');
    }

    // Si on définit cet email comme primaire, retirer le flag primaire des autres
    if (updates.isPrimary) {
      await this.prisma.recruiterEmails.updateMany({
        where: { recruiterId },
        data: { isPrimary: false }
      });
    }

    return this.prisma.recruiterEmails.update({
      where: { id: emailId },
      data: updates
    });
  }

  async deleteRecruiterEmail(recruiterId: string, emailId: string) {
    // Vérifier que l'email appartient bien au recruteur
    const existingEmail = await this.prisma.recruiterEmails.findFirst({
      where: {
        id: emailId,
        recruiterId
      }
    });

    if (!existingEmail) {
      throw new Error('Email non trouvé');
    }

    // Ne pas permettre la suppression de l'email primaire si c'est le seul
    if (existingEmail.isPrimary) {
      const otherEmails = await this.prisma.recruiterEmails.findMany({
        where: {
          recruiterId,
          id: { not: emailId }
        }
      });

      if (otherEmails.length === 0) {
        throw new Error('Impossible de supprimer le seul email primaire');
      }

      // Si on supprime l'email primaire, définir le plus ancien comme primaire
      await this.prisma.recruiterEmails.update({
        where: { id: otherEmails[0].id },
        data: { isPrimary: true }
      });
    }

    return this.prisma.recruiterEmails.delete({
      where: { id: emailId }
    });
  }
}
