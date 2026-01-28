/*
  Warnings:

  - You are about to drop the column `subjectKey` on the `JobOffers` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[recruiterEmail]` on the table `JobOffers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `recruiterEmail` to the `JobOffers` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "JobOffers_subjectKey_key";

-- AlterTable
ALTER TABLE "JobOffers" DROP COLUMN "subjectKey",
ADD COLUMN     "recruiterEmail" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Recruiters" ADD COLUMN     "responsible" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "JobOffers_recruiterEmail_key" ON "JobOffers"("recruiterEmail");
