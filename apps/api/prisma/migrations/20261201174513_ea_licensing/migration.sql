-- CreateEnum
CREATE TYPE "EaAccountType" AS ENUM ('DEMO', 'REAL');

-- CreateEnum
CREATE TYPE "EaActivationStatus" AS ENUM ('ACTIVE', 'BLOCKED');

-- CreateTable
CREATE TABLE "ea_activations" (
    "id" TEXT NOT NULL,
    "licenseId" TEXT NOT NULL,
    "accountLogin" TEXT NOT NULL,
    "accountType" "EaAccountType" NOT NULL,
    "broker" TEXT,
    "server" TEXT NOT NULL,
    "platform" "Platform" NOT NULL DEFAULT 'MT5',
    "status" "EaActivationStatus" NOT NULL DEFAULT 'ACTIVE',
    "eaVersion" TEXT,
    "balance" DECIMAL(65,30),
    "equity" DECIMAL(65,30),
    "openPositions" INTEGER NOT NULL DEFAULT 0,
    "lastIp" TEXT,
    "lastSeenAt" TIMESTAMP(3),
    "firstSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ea_activations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ea_trades" (
    "id" TEXT NOT NULL,
    "activationId" TEXT NOT NULL,
    "ticket" TEXT NOT NULL,
    "strategy" TEXT,
    "symbol" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "lots" DECIMAL(65,30) NOT NULL,
    "openPrice" DECIMAL(65,30) NOT NULL,
    "openTime" TIMESTAMP(3) NOT NULL,
    "sl" DECIMAL(65,30),
    "tp" DECIMAL(65,30),
    "closePrice" DECIMAL(65,30),
    "closeTime" TIMESTAMP(3),
    "profit" DECIMAL(65,30),
    "reason" TEXT,
    "open" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ea_trades_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ea_activations_licenseId_key" ON "ea_activations"("licenseId");

-- CreateIndex
CREATE INDEX "ea_activations_accountLogin_idx" ON "ea_activations"("accountLogin");

-- CreateIndex
CREATE INDEX "ea_activations_lastSeenAt_idx" ON "ea_activations"("lastSeenAt");

-- CreateIndex
CREATE INDEX "ea_trades_activationId_openTime_idx" ON "ea_trades"("activationId", "openTime");

-- CreateIndex
CREATE UNIQUE INDEX "ea_trades_activationId_ticket_key" ON "ea_trades"("activationId", "ticket");

-- AddForeignKey
ALTER TABLE "ea_activations" ADD CONSTRAINT "ea_activations_licenseId_fkey" FOREIGN KEY ("licenseId") REFERENCES "bot_licenses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ea_trades" ADD CONSTRAINT "ea_trades_activationId_fkey" FOREIGN KEY ("activationId") REFERENCES "ea_activations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
