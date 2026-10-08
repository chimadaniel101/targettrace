-- AlterTable
ALTER TABLE "WorkerProfile" ADD COLUMN "verificationNote" TEXT;
ALTER TABLE "WorkerProfile" ADD COLUMN "verifiedAt" DATETIME;
ALTER TABLE "WorkerProfile" ADD COLUMN "verifiedById" TEXT;
