-- DropForeignKey
ALTER TABLE "Applications" DROP CONSTRAINT "Applications_jobOfferId_fkey";

-- AlterTable
ALTER TABLE "Applications" ALTER COLUMN "jobOfferId" DROP NOT NULL;

-- AddForeignKey
ALTER TABLE "Applications" ADD CONSTRAINT "Applications_jobOfferId_fkey" FOREIGN KEY ("jobOfferId") REFERENCES "JobOffers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
