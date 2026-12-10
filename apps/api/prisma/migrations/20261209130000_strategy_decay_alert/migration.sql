-- Strategy decay alerts: notify an EA owner when one strategy's recent
-- realised P&L turns negative, so a decayed strategy is caught in weeks
-- rather than after it bleeds. Adds one NotificationType value; dedup and
-- state live in the existing `notifications` table (no new table).
--
-- Note: ALTER TYPE ... ADD VALUE runs inside Prisma's transaction, which
-- PostgreSQL 12+ permits as long as the new value is not used in the same
-- transaction. Nothing below inserts a STRATEGY_DECAY row, so this is safe.

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'STRATEGY_DECAY';
