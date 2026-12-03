-- CreateTable
CREATE TABLE "product_prices" (
    "id" TEXT NOT NULL,
    "productSlug" TEXT NOT NULL,
    "basePrice" DECIMAL(12,2) NOT NULL,
    "extraAccountPrice" DECIMAL(12,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_prices_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_prices_productSlug_key" ON "product_prices"("productSlug");
