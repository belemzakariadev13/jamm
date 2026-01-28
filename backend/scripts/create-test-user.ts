import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createTestUser() {
  try {
    // Créer d'abord une entreprise
    const company = await prisma.companies.create({
      data: {
        name: 'Test Company',
        domain: 'test.com'
      }
    });

    // Créer un recruteur de test
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const recruiter = await prisma.recruiters.create({
      data: {
        email: 'admin@test.com',
        passwordHash: hashedPassword,
        role: 'ADMIN',
        companyId: company.id
      }
    });

    console.log('✅ Utilisateur de test créé :');
    console.log('Email: admin@test.com');
    console.log('Mot de passe: admin123');
    console.log('Entreprise:', company.name);

  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'utilisateur de test:', error);
  } finally {
    await prisma.$disconnect();
  }
}

createTestUser();