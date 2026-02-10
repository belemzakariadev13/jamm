-- CreateTable
CREATE TABLE "CvImages" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "filename" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "isFace" BOOLEAN NOT NULL DEFAULT false,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CvImages_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "CvImages" ADD CONSTRAINT "CvImages_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
