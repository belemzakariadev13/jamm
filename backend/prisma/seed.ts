import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding DB...');

  // Idempotent company
  let company = await prisma.companies.findFirst({ where: { name: 'SeedCo' } });
  if (!company) company = await prisma.companies.create({ data: { name: 'SeedCo', domain: 'seed.co' } });

  // Hash the password
  const hashedPassword = await bcrypt.hash('seed123', 10);

  // Idempotent recruiter
  let recruiter = await prisma.recruiters.findUnique({ where: { email: 'seed@seed.co' } });
  if (!recruiter) {
    recruiter = await prisma.recruiters.create({ data: { companyId: company.id, email: 'seed@seed.co', passwordHash: hashedPassword, role: 'ADMIN', responsible: 'Marie Dupont' } });
  } else {
    recruiter = await prisma.recruiters.update({ where: { email: 'seed@seed.co' }, data: { passwordHash: hashedPassword, responsible: 'Marie Dupont' } });
  }

  // Idempotent job offer
  let jobOffer = await prisma.jobOffers.findFirst({ where: { recruiterEmail: 'seed@seed.co' } });
  if (!jobOffer) jobOffer = await prisma.jobOffers.create({ data: { companyId: company.id, createdById: recruiter.id, title: 'Seed Job', recruiterEmail: 'seed@seed.co', rawDescription: 'seeded job', status: 'OPEN' } });

  console.log('Seeded:', { companyId: company.id, recruiterId: recruiter.id, jobOfferId: jobOffer.id });
  // Store ids to a file for CI or tests if needed
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
