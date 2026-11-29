-- AlterTable
ALTER TABLE "MealEntry" ADD COLUMN     "ingredients" JSONB,
ADD COLUMN     "time" TEXT;

-- AlterTable
ALTER TABLE "ShoppingItem" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'other';
