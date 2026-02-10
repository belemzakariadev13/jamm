-- AlterTable
ALTER TABLE "Companies" ADD COLUMN     "address" TEXT,
ADD COLUMN     "businessEmail" TEXT,
ADD COLUMN     "companySize" TEXT,
ADD COLUMN     "facebook" TEXT,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "isPremium" BOOLEAN DEFAULT false,
ADD COLUMN     "linkedin" TEXT,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "phoneNumber" TEXT,
ADD COLUMN     "plan" TEXT,
ADD COLUMN     "twitter" TEXT,
ADD COLUMN     "website" TEXT;

-- AlterTable
ALTER TABLE "Recruiters" ADD COLUMN     "avatarUrl" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "firstName" TEXT,
ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lastName" TEXT,
ADD COLUMN     "themePref" TEXT;
