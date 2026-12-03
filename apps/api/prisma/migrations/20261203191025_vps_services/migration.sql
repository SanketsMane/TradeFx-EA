-- CreateEnum
CREATE TYPE "OrderKind" AS ENUM ('BOT', 'VPS');

-- CreateEnum
CREATE TYPE "VpsStatus" AS ENUM ('PENDING_SETUP', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'EXPIRED');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "billingCycle" TEXT,
ADD COLUMN     "kind" "OrderKind" NOT NULL DEFAULT 'BOT';

-- CreateTable
CREATE TABLE "vps_services" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "cycle" TEXT NOT NULL,
    "status" "VpsStatus" NOT NULL DEFAULT 'PENDING_SETUP',
    "dueBy" TIMESTAMP(3) NOT NULL,
    "host" TEXT,
    "port" INTEGER,
    "username" TEXT,
    "passwordEnc" TEXT,
    "notes" TEXT,
    "provisionedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vps_services_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "vps_services_orderId_key" ON "vps_services"("orderId");

-- CreateIndex
CREATE INDEX "vps_services_userId_status_idx" ON "vps_services"("userId", "status");

-- CreateIndex
CREATE INDEX "vps_services_status_idx" ON "vps_services"("status");

-- AddForeignKey
ALTER TABLE "vps_services" ADD CONSTRAINT "vps_services_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vps_services" ADD CONSTRAINT "vps_services_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
