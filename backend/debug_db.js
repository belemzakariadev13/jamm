
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('--- Recruiters ---');
    const recruiters = await prisma.recruiters.findMany();
    recruiters.forEach(r => console.log(`ID: ${r.id}, Email: ${r.email}, CompanyID: ${r.companyId}`));

    console.log('\n--- Job Offers ---');
    const jobs = await prisma.jobOffers.findMany();
    jobs.forEach(j => console.log(`ID: ${j.id}, Title: ${j.title}, CompanyID: ${j.companyId}, Status: ${j.status}`));
}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
