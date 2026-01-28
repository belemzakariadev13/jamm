-- CreateTable
CREATE TABLE "RecruiterEmails" (
    "id" TEXT NOT NULL,
    "recruiterId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "label" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RecruiterEmails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruiterEmails_recruiterId_email_key" ON "RecruiterEmails"("recruiterId", "email");

-- AddForeignKey
ALTER TABLE "RecruiterEmails" ADD CONSTRAINT "RecruiterEmails_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "Recruiters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
