-- AlterTable
ALTER TABLE "User" ADD COLUMN     "cancelRequestedAt" TIMESTAMP(3),
ADD COLUMN     "lastPaymentAt" TIMESTAMP(3),
ADD COLUMN     "lastPaymentStatus" TEXT,
ADD COLUMN     "mpPreapprovalId" TEXT,
ADD COLUMN     "paidUntil" TIMESTAMP(3),
ADD COLUMN     "subscriptionStatus" TEXT;

-- CreateTable
CREATE TABLE "MpNotification" (
    "id" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "result" TEXT,

    CONSTRAINT "MpNotification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MpNotification_resourceId_type_key" ON "MpNotification"("resourceId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "User_mpPreapprovalId_key" ON "User"("mpPreapprovalId");
