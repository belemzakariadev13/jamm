/*
  Warnings:

  - A unique constraint covering the columns `[sessionId]` on the table `RefreshTokens` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `sessionId` to the `RefreshTokens` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "RefreshTokens" ADD COLUMN     "sessionId" TEXT;

-- Update existing records with unique session IDs
UPDATE "RefreshTokens" SET "sessionId" = gen_random_uuid()::text WHERE "sessionId" IS NULL;

-- Make the column NOT NULL
ALTER TABLE "RefreshTokens" ALTER COLUMN "sessionId" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "RefreshTokens_sessionId_key" ON "RefreshTokens"("sessionId");
