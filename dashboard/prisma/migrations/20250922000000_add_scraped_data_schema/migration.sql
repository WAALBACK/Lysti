-- CreateTable
CREATE TABLE "vendor_center_data" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "shopName" TEXT,
    "orders" JSONB NOT NULL,
    "products" JSONB NOT NULL,
    "promotions" JSONB,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_center_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketplace_data" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "region" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "products" JSONB NOT NULL,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketplace_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scraping_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endTime" TIMESTAMP(3),
    "itemsScraped" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB NOT NULL,
    "rateLimit" JSONB NOT NULL,
    "marketplaceDataId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scraping_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scraped_products" (
    "id" TEXT NOT NULL,
    "marketplaceDataId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "originalPrice" DOUBLE PRECISION NOT NULL,
    "discountedPrice" DOUBLE PRECISION,
    "discountPercentage" DOUBLE PRECISION,
    "currency" TEXT NOT NULL,
    "verifiedRating" DOUBLE PRECISION,
    "reviewCount" INTEGER,
    "flashSale" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "specifications" JSONB,
    "technicalSheet" JSONB,
    "mainFeatures" JSONB,
    "keyFeatures" JSONB,
    "whatsInTheBox" JSONB,
    "unitsRemaining" INTEGER,
    "specialOffers" JSONB,
    "reviews" JSONB,
    "images" JSONB,
    "category" TEXT,
    "seller" TEXT,
    "sourceUrl" TEXT NOT NULL,
    "scrapedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scraped_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_validation_logs" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "dataType" TEXT NOT NULL,
    "dataId" TEXT NOT NULL,
    "validationRules" JSONB NOT NULL,
    "validationResults" JSONB NOT NULL,
    "isValid" BOOLEAN NOT NULL,
    "errors" JSONB,
    "warnings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_validation_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendor_center_data_userId_scrapedAt_idx" ON "vendor_center_data"("userId", "scrapedAt");

-- CreateIndex
CREATE INDEX "marketplace_data_region_scrapedAt_idx" ON "marketplace_data"("region", "scrapedAt");

-- CreateIndex
CREATE INDEX "marketplace_data_userId_scrapedAt_idx" ON "marketplace_data"("userId", "scrapedAt");

-- CreateIndex
CREATE INDEX "scraping_sessions_userId_type_status_idx" ON "scraping_sessions"("userId", "type", "status");

-- CreateIndex
CREATE INDEX "scraping_sessions_status_startTime_idx" ON "scraping_sessions"("status", "startTime");

-- CreateIndex
CREATE INDEX "scraped_products_marketplaceDataId_productId_idx" ON "scraped_products"("marketplaceDataId", "productId");

-- CreateIndex
CREATE INDEX "scraped_products_category_scrapedAt_idx" ON "scraped_products"("category", "scrapedAt");

-- CreateIndex
CREATE INDEX "scraped_products_seller_scrapedAt_idx" ON "scraped_products"("seller", "scrapedAt");

-- CreateIndex
CREATE INDEX "data_validation_logs_dataType_isValid_idx" ON "data_validation_logs"("dataType", "isValid");

-- CreateIndex
CREATE INDEX "data_validation_logs_userId_createdAt_idx" ON "data_validation_logs"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "vendor_center_data" ADD CONSTRAINT "vendor_center_data_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "marketplace_data" ADD CONSTRAINT "marketplace_data_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "scraping_sessions" ADD CONSTRAINT "scraping_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "scraping_sessions" ADD CONSTRAINT "scraping_sessions_marketplaceDataId_fkey" FOREIGN KEY ("marketplaceDataId") REFERENCES "marketplace_data"("id") ON DELETE SET NULL;

-- AddForeignKey
ALTER TABLE "scraped_products" ADD CONSTRAINT "scraped_products_marketplaceDataId_fkey" FOREIGN KEY ("marketplaceDataId") REFERENCES "marketplace_data"("id") ON DELETE CASCADE;

-- AddForeignKey
ALTER TABLE "data_validation_logs" ADD CONSTRAINT "data_validation_logs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE;