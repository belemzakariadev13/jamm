-- DropIndex
DROP INDEX "JobOffers_recruiterEmail_key";

-- AlterTable
ALTER TABLE "Candidates" ADD COLUMN     "avatarUrl" TEXT,
ADD COLUMN     "gayaScore" DOUBLE PRECISION,
ADD COLUMN     "latestCvUrl" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "skills" JSONB,
ADD COLUMN     "title" TEXT;

-- AlterTable
ALTER TABLE "JobOffers" ADD COLUMN     "contractType" TEXT,
ADD COLUMN     "experience" TEXT,
ADD COLUMN     "expiresAt" TIMESTAMP(3),
ADD COLUMN     "pipelineStats" JSONB,
ADD COLUMN     "postedAt" TIMESTAMP(3),
ADD COLUMN     "rating" DOUBLE PRECISION DEFAULT 0,
ADD COLUMN     "requirements" JSONB,
ADD COLUMN     "responsibilities" JSONB,
ADD COLUMN     "skills" JSONB,
ADD COLUMN     "team" JSONB,
ADD COLUMN     "workLocation" TEXT,
ADD COLUMN     "workMode" TEXT;

-- CreateTable
CREATE TABLE "CandidateNotes" (
    "id" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "authorId" TEXT,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CandidateNotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JobOfferTeam" (
    "id" TEXT NOT NULL,
    "jobOfferId" TEXT NOT NULL,
    "recruiterId" TEXT NOT NULL,
    "role" TEXT,
    "tag" TEXT,

    CONSTRAINT "JobOfferTeam_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "CandidateNotes" ADD CONSTRAINT "CandidateNotes_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateNotes" ADD CONSTRAINT "CandidateNotes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "Recruiters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOfferTeam" ADD CONSTRAINT "JobOfferTeam_jobOfferId_fkey" FOREIGN KEY ("jobOfferId") REFERENCES "JobOffers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JobOfferTeam" ADD CONSTRAINT "JobOfferTeam_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "Recruiters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
