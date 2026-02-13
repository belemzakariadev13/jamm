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

  // Ensure pipeline stages exist for this job (idempotent)
  let stages = await prisma.pipelineStage.findMany({ where: { jobOfferId: jobOffer.id }, orderBy: { position: 'asc' } });
  if (!stages || stages.length === 0) {
    // Use the canonical set requested: Nouveau, À évaluer, Préselectionnés, Entretien, Embauchés
    const names = ['Nouveau', 'À évaluer', 'Préselectionnés', 'Entretien', 'Embauchés'];
    for (let i = 0; i < names.length; i++) {
      await prisma.pipelineStage.create({ data: { jobOfferId: jobOffer.id, name: names[i], position: i } });
    }
    stages = await prisma.pipelineStage.findMany({ where: { jobOfferId: jobOffer.id }, orderBy: { position: 'asc' } });
  }

  // Create a couple of seed candidates and applications if none exist
  let cand1 = await prisma.candidates.findFirst({ where: { email: 'seed.cand1@seed.co' } });
  if (!cand1) cand1 = await prisma.candidates.create({ data: { email: 'seed.cand1@seed.co', firstName: 'Alexandre', lastName: 'Dubois', pipelineState: 'Nouveau' } });
  let cand2 = await prisma.candidates.findFirst({ where: { email: 'seed.cand2@seed.co' } });
  if (!cand2) cand2 = await prisma.candidates.create({ data: { email: 'seed.cand2@seed.co', firstName: 'Clara', lastName: 'Petit', pipelineState: 'Nouveau' } });

  let app1 = await prisma.applications.findFirst({ where: { candidateId: cand1.id, jobOfferId: jobOffer.id } });
  if (!app1) app1 = await prisma.applications.create({ data: { candidateId: cand1.id, jobOfferId: jobOffer.id, emailBody: 'Resume text', cvFileUrl: null, status: 'TO_REVIEW' } });
  let app2 = await prisma.applications.findFirst({ where: { candidateId: cand2.id, jobOfferId: jobOffer.id } });
  if (!app2) app2 = await prisma.applications.create({ data: { candidateId: cand2.id, jobOfferId: jobOffer.id, emailBody: 'Resume text', cvFileUrl: null, status: 'TO_REVIEW' } });

  // Create pipeline items if missing
  const existingItems = await prisma.pipelineItem.findMany({ where: { applicationId: { in: [app1.id, app2.id] } } });
  if (!existingItems || existingItems.length === 0) {
    await prisma.pipelineItem.create({ data: { applicationId: app1.id, stageId: stages[0].id, position: 0 } });
    await prisma.pipelineItem.create({ data: { applicationId: app2.id, stageId: stages[1].id, position: 0 } });
  }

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
