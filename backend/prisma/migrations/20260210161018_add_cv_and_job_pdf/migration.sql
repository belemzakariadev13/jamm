-- AlterTable
ALTER TABLE "Candidates" ADD COLUMN     "cvCloudinaryId" TEXT,
ADD COLUMN     "cvUrl" TEXT;

-- AlterTable
ALTER TABLE "JobOffers" ADD COLUMN     "publishPdfCloudinaryId" TEXT,
ADD COLUMN     "publishPdfUrl" TEXT;

-- CreateTable
CREATE TABLE "JobSkill" (
    "id" TEXT NOT NULL,
    "jobOfferId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "weight" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobSkill_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "JobSkill" ADD CONSTRAINT "JobSkill_jobOfferId_fkey" FOREIGN KEY ("jobOfferId") REFERENCES "JobOffers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
