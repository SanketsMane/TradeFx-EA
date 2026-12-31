-- Add an optional promotional sale price for a product's first account.
-- Nullable and additive: safe to apply with old code still running (old code
-- simply ignores the column). When set below "basePrice" it is the amount every
-- buyer is charged for the first account; "basePrice" becomes the list anchor.
ALTER TABLE "product_prices" ADD COLUMN "salePrice" DECIMAL(12,2);
