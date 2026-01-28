-- CreateTable
CREATE TABLE "DlqEntries" (
    "id" TEXT NOT NULL,
    "originalJobId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "failedReason" TEXT,
    "attemptsMade" INTEGER NOT NULL,
    "movedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requeued" BOOLEAN NOT NULL DEFAULT false,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "DlqEntries_pkey" PRIMARY KEY ("id")
);
