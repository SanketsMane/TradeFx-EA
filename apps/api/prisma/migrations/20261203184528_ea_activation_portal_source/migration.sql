-- AlterTable
ALTER TABLE "ea_activations" ADD COLUMN     "source" TEXT DEFAULT 'EA',
ALTER COLUMN "server" DROP NOT NULL;
