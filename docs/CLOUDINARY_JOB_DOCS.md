Changes for Cloudinary CVs and Job PDF generation

1) Prisma changes (run migration):
   npx prisma migrate dev --name add_cv_and_job_pdf

   - Adds fields to `Candidates`:
     - `cvCloudinaryId`, `cvUrl`
   - Adds fields to `JobOffers`:
     - `publishPdfUrl`, `publishPdfCloudinaryId`
   - Adds model `JobSkill` and relation `jobSkills` on `JobOffers`.

2) New services/files:
   - `backend/src/files/cloudinary.service.ts` : Cloudinary upload helpers
   - `backend/src/files/files.service.ts` : uploadCvFromBuffer() which saves to DB
   - `backend/src/ai/ai.service.ts` : new methods `extractKeySkills()` and `generateJobDocument()`
   - `backend/src/queue/queue.service.ts` : supports `type: 'generate_job_doc'` jobs to generate PDF and upload to Cloudinary

3) API endpoints:
   - POST `/api/files/upload-cv` accepts optional `candidateId` in body; if present, the CV is uploaded to Cloudinary and candidate updated
   - POST `/api/jobs/:id/generate-document` : enqueues a background job to generate a printable PDF and extract top 4 skills

4) Environment variables required:
   - CLOUDINARY_CLOUD_NAME
   - CLOUDINARY_API_KEY
   - CLOUDINARY_API_SECRET

5) Notes:
   - Puppeteer is used to render HTML -> PDF. Ensure required dependencies are available in your environment (fonts, etc.).
   - The queue worker will fall back to writing the PDF to `./tmp/` when Cloudinary is not configured.
   - After migration, update seeds if necessary.
