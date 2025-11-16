-- Update default currency from NGN to KES for existing users
UPDATE "User" SET currency = 'KES', "countryCode" = 'KE' WHERE currency = 'NGN';

-- Update categories default currency
UPDATE "Category" SET "currencyCode" = 'KES' WHERE "currencyCode" = 'NGN';