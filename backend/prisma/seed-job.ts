import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Seeding detailed job offer...');

    // Use the first available company and recruiter, or create if none exist
    let company = await prisma.companies.findFirst();
    if (!company) {
        company = await prisma.companies.create({
            data: {
                name: 'GAYA Tech',
                domain: 'gaya.com',
                isPremium: true,
                plan: 'Enterprise',
            },
        });
    }

    let recruiter = await prisma.recruiters.findFirst({ where: { companyId: company.id } });
    if (!recruiter) {
        recruiter = await prisma.recruiters.create({
            data: {
                email: 'jean.dupont@gaya.com',
                passwordHash: 'hashed_password_placeholder', // Not used for real login in this seed context
                role: 'admin',
                firstName: 'Jean',
                lastName: 'Dupont',
                companyId: company.id,
            },
        });
    }

    const job = await prisma.jobOffers.create({
        data: {
            companyId: company.id,
            createdById: recruiter.id,
            title: 'Senior React Developer',
            recruiterEmail: recruiter.email,
            rawDescription: 'As a Senior React Developer at GAYA, you will be responsible for architecting and building highly scalable, performant frontend systems. You will work closely with product and design to deliver exceptional UX.',
            status: 'OPEN',
            contractType: 'CDI',
            workLocation: 'Paris, France (Remote Friendly)',
            workMode: 'Hybrid',
            experience: 'Senior (5+ years)',
            rating: 4.8,
            postedAt: new Date(), // Posted "now"

            // JSON Fields
            responsibilities: [
                'Design and implement complex frontend architectures using React and TypeScript.',
                'Optimize application performance for maximum speed and scalability.',
                'Mentor junior developers and lead code reviews to ensure best practices.',
                'Collaborate with backend engineers to integrate RESTful and GraphQL APIs.'
            ],
            requirements: [
                'Deep expertise in React, including Hooks, Context, and performance optimization.',
                'Strong command of TypeScript and modern JavaScript (ES6+).',
                'Experience with state management libraries (Redux Toolkit, Zustand).',
                'Familiarity with Tailwind CSS and modern styling patterns.'
            ],
            skills: [
                { name: 'React Core', weight: '40%', color: 'bg-accent-gold' },
                { name: 'TypeScript', weight: '25%', color: 'bg-blue-500' },
                { name: 'System Design', weight: '20%', color: 'bg-purple-500' },
                { name: 'Testing', weight: '15%', color: 'bg-emerald-500' }
            ],
            team: [
                { name: 'Jean Dupont', role: 'Hiring Manager', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDjvjCmR1OrIIlFPmvqGA8M6h6FT_fCYh_V8o8YuQEpxxMENlwolI79VLQNlagoevnmV31Qt9bFXXT8Hjrh69rdUGIYLKGReftJ7_bIeBZ0OfpoSIGeyT--gDqEhzzhvABk0Z7ATD4PF7Sm95D7xJjKY3CzIs6BJLiGk92vq02rExzumFLIhABWMxA-s9amtfGevDR4pOP_4LwzaMk7Q_5LmrnyUcr9ePVThjqDkW1XaStu02oAMYKDRcYRKVkZJWomcSXlXtMzar6m', tag: 'Owner' },
                { name: 'Sarah Lemoine', role: 'Tech Lead', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDFYOoeWN9j2eOMMfVmh3RBGYWBnRkzUCqnyop10dq-hMHjdM_1Tk7GZFOR8je5VrR5Vf3zbQbjWaPwK307tKmzaZESqDTms14gOASoqEgZ-gc1SnRaAiGzFSMGNaOhgmC5VdstSi1hldS50ZPoLgkJDH9ZS4HXhv8o8W8KVxXUGZBrIW1Qu5qqm2DobdSfzpq2PR0vPWtSvukUeSaTuFPgedaPzgZ1yrmn1OTy4opr0SI3Tvqmkp8f7mfbHFIcu2mSy3hmAxaa0R8Y', tag: 'Reviewer' },
                { name: 'Marcus Valerius', role: 'Recruiter', avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAhmIdd5S-Ltt0rq2HUbGBVVxc1vWhleHsnO6UNX6OGsa8ou-vRFZ7CFjjUzbsAfniWI6g8aZOReABr5XgrsxOXxErbkJVr8NWW082GI1jhrnAnD_eBypeI5eMHgtLIbDtM_XU0grxbQoesWfK6YI7gYcqcRk41sdGVvh-ss8G7DLtYz6We_oS5xHwrST7XlgNBAymyWGiLGgGw3G3Nw54ScnWDLw0lgG3O6dgp9qqpRG6_ViDB3A0LPBk-Cex2J4MMJunoulFEC1xX', tag: 'Admin' }
            ],
            pipelineStats: {
                candidates: 24,
                new: 12,
                interview: 8,
                hired: 2
            }
        },
    });

    console.log(`Created Job Offer: ${job.id}`);
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
