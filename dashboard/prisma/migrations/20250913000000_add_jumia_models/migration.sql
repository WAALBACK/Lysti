-- Create categories table
CREATE TABLE "categories" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "commission_percent" REAL NOT NULL DEFAULT 15.0,
    "currency_code" TEXT NOT NULL DEFAULT 'NGN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL
);

-- Create unique index on category name
CREATE UNIQUE INDEX "categories_name_key" ON "categories"("name");

-- Create competitor_listings table
CREATE TABLE "competitor_listings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "brand" TEXT,
    "price" REAL NOT NULL,
    "image_url" TEXT,
    "seller_name" TEXT,
    "rating" REAL,
    "review_count" INTEGER,
    "badges" JSONB,
    "category_id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "scraped_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" TEXT NOT NULL,
    CONSTRAINT "competitor_listings_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "competitor_listings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Create indexes for competitor_listings
CREATE INDEX "competitor_listings_user_id_category_id_idx" ON "competitor_listings"("user_id", "category_id");
CREATE INDEX "competitor_listings_scraped_at_idx" ON "competitor_listings"("scraped_at");

-- Create seller_listings table
CREATE TABLE "seller_listings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sku" TEXT,
    "costs" JSONB NOT NULL,
    "desired_price" REAL,
    "global_price" REAL,
    "category_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "seller_listings_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "seller_listings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Create indexes for seller_listings
CREATE INDEX "seller_listings_user_id_category_id_idx" ON "seller_listings"("user_id", "category_id");

-- Create screenshot_ocr table
CREATE TABLE "screenshot_ocr" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "raw_text" TEXT NOT NULL,
    "extracted_json" JSONB,
    "status" TEXT NOT NULL DEFAULT 'pending_review',
    "file_path" TEXT,
    "review_expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "screenshot_ocr_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Create indexes for screenshot_ocr
CREATE INDEX "screenshot_ocr_user_id_status_idx" ON "screenshot_ocr"("user_id", "status");
CREATE INDEX "screenshot_ocr_review_expires_at_idx" ON "screenshot_ocr"("review_expires_at");

-- Create recommendations table
CREATE TABLE "recommendations" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "seller_listing_id" TEXT NOT NULL,
    "recommended_price" REAL NOT NULL,
    "reasoning" TEXT NOT NULL,
    "alternatives" JSONB,
    "ai_provider" TEXT NOT NULL DEFAULT 'openai',
    "confidence" REAL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "recommendations_seller_listing_id_fkey" FOREIGN KEY ("seller_listing_id") REFERENCES "seller_listings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- Create index for recommendations
CREATE INDEX "recommendations_seller_listing_id_idx" ON "recommendations"("seller_listing_id");

-- Update users table to add new relations (if not already present)
-- Note: These would be added by Prisma generate, but including for completeness

-- Insert default categories
INSERT INTO "categories" ("id", "name", "commission_percent", "currency_code") VALUES
('cat_audio_hifi', 'Audio & Hifi', 10.0, 'NGN'),
('cat_automotive', 'Automotive', 20.0, 'NGN'),
('cat_bedding', 'Bedding', 15.0, 'NGN'),
('cat_bulky_sports', 'Bulky Sporting Goods', 18.0, 'NGN'),
('cat_camera', 'Camera', 10.0, 'NGN'),
('cat_computers', 'Computers', 8.0, 'NGN'),
('cat_computing_acc', 'Computing Accessories', 15.0, 'NGN'),
('cat_cooktops', 'Cooktops', 10.0, 'NGN'),
('cat_cookware', 'Cookware', 20.0, 'NGN'),
('cat_data_storage', 'Data Storage', 15.0, 'NGN'),
('cat_desktops', 'Desktops & Monitors', 15.0, 'NGN'),
('cat_diapers', 'Diapers', 15.0, 'NGN'),
('cat_electronics_acc', 'Electronics Accessories', 15.0, 'NGN'),
('cat_fashion', 'Fashion', 15.0, 'NGN'),
('cat_fragrances', 'Fragrances', 22.0, 'NGN'),
('cat_furniture', 'Furniture', 20.0, 'NGN'),
('cat_gaming', 'Gaming Consoles', 12.0, 'NGN'),
('cat_grocery', 'Grocery', 20.0, 'NGN'),
('cat_hair_ext', 'Hair Extensions', 22.0, 'NGN'),
('cat_hair_tools', 'Hair tools & beauty appliances', 15.0, 'NGN'),
('cat_health_beauty', 'Health & Beauty', 22.0, 'NGN'),
('cat_home', 'Home', 20.0, 'NGN'),
('cat_kids_baby', 'Kids & Baby', 20.0, 'NGN'),
('cat_large_app', 'Large Appliances', 10.0, 'NGN'),
('cat_lighting', 'Lighting', 15.0, 'NGN'),
('cat_mobile', 'Mobile Phones', 6.0, 'NGN'),
('cat_printers', 'Printers & Scanners', 15.0, 'NGN'),
('cat_small_app', 'Small Appliances', 12.0, 'NGN'),
('cat_sporting', 'Sporting Goods', 18.0, 'NGN'),
('cat_general', 'General', 15.0, 'NGN');