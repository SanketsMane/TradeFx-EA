-- Admin "view as user" (impersonation). Additive and backward-compatible:
-- both columns are nullable, so a normal login (which leaves them null) and
-- old running code are unaffected. `impersonatedById` records which admin
-- opened the session; `expiresAt` bounds an impersonation session's lifetime.

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN "impersonatedById" TEXT;
ALTER TABLE "sessions" ADD COLUMN "expiresAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "sessions_impersonatedById_idx" ON "sessions"("impersonatedById");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_impersonatedById_fkey" FOREIGN KEY ("impersonatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
