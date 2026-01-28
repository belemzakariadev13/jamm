"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('Seeding DB...');
    let company = await prisma.companies.findFirst({ where: { name: 'SeedCo' } });
    if (!company)
        company = await prisma.companies.create({ data: { name: 'SeedCo', domain: 'seed.co' } });
    let recruiter = await prisma.recruiters.findUnique({ where: { email: 'seed@seed.co' } });
    if (!recruiter)
        recruiter = await prisma.recruiters.create({ data: { companyId: company.id, email: 'seed@seed.co', passwordHash: 'seed', role: 'ADMIN' } });
    let jobOffer = await prisma.jobOffers.findFirst({ where: { subjectKey: 'SEED_JOB' } });
    if (!jobOffer)
        jobOffer = await prisma.jobOffers.create({ data: { companyId: company.id, createdById: recruiter.id, title: 'Seed Job', subjectKey: 'SEED_JOB', rawDescription: 'seeded job', status: 'OPEN' } });
    console.log('Seeded:', { companyId: company.id, recruiterId: recruiter.id, jobOfferId: jobOffer.id });
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map