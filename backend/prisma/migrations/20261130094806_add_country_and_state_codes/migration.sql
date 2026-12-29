-- AlterTable
ALTER TABLE "user_settings" ADD COLUMN     "country_code" VARCHAR(2) NOT NULL DEFAULT 'IN',
ADD COLUMN     "state_code" VARCHAR(10);
