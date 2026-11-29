-- AlterTable
ALTER TABLE "MoveEntry" ADD COLUMN     "done" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "time" TEXT;

-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "mealMode" TEXT NOT NULL DEFAULT 'simple',
ADD COLUMN     "weightGoalTenths" INTEGER;
