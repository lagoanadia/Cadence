/*
  Warnings:

  - You are about to drop the column `monthlyBudgetCents` on the `UserSettings` table. All the data in the column will be lost.
  - You are about to drop the column `privateMode` on the `UserSettings` table. All the data in the column will be lost.
  - You are about to drop the column `weekStartsOn` on the `UserSettings` table. All the data in the column will be lost.
  - You are about to drop the `Area` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Book` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Chore` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ChoreLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Expense` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ExpenseCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Metric` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MetricEntry` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ReadingLog` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RecurringTask` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RecurringTaskCompletion` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Routine` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RoutineStep` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `RoutineStepCheck` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Task` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Workout` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "MealSlot" AS ENUM ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK');

-- DropForeignKey
ALTER TABLE "Area" DROP CONSTRAINT "Area_userId_fkey";

-- DropForeignKey
ALTER TABLE "Book" DROP CONSTRAINT "Book_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Book" DROP CONSTRAINT "Book_userId_fkey";

-- DropForeignKey
ALTER TABLE "Chore" DROP CONSTRAINT "Chore_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Chore" DROP CONSTRAINT "Chore_userId_fkey";

-- DropForeignKey
ALTER TABLE "ChoreLog" DROP CONSTRAINT "ChoreLog_choreId_fkey";

-- DropForeignKey
ALTER TABLE "ChoreLog" DROP CONSTRAINT "ChoreLog_userId_fkey";

-- DropForeignKey
ALTER TABLE "Expense" DROP CONSTRAINT "Expense_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Expense" DROP CONSTRAINT "Expense_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "Expense" DROP CONSTRAINT "Expense_userId_fkey";

-- DropForeignKey
ALTER TABLE "ExpenseCategory" DROP CONSTRAINT "ExpenseCategory_userId_fkey";

-- DropForeignKey
ALTER TABLE "Metric" DROP CONSTRAINT "Metric_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Metric" DROP CONSTRAINT "Metric_userId_fkey";

-- DropForeignKey
ALTER TABLE "MetricEntry" DROP CONSTRAINT "MetricEntry_metricId_fkey";

-- DropForeignKey
ALTER TABLE "MetricEntry" DROP CONSTRAINT "MetricEntry_userId_fkey";

-- DropForeignKey
ALTER TABLE "ReadingLog" DROP CONSTRAINT "ReadingLog_bookId_fkey";

-- DropForeignKey
ALTER TABLE "ReadingLog" DROP CONSTRAINT "ReadingLog_userId_fkey";

-- DropForeignKey
ALTER TABLE "RecurringTask" DROP CONSTRAINT "RecurringTask_areaId_fkey";

-- DropForeignKey
ALTER TABLE "RecurringTask" DROP CONSTRAINT "RecurringTask_userId_fkey";

-- DropForeignKey
ALTER TABLE "RecurringTaskCompletion" DROP CONSTRAINT "RecurringTaskCompletion_recurringTaskId_fkey";

-- DropForeignKey
ALTER TABLE "RecurringTaskCompletion" DROP CONSTRAINT "RecurringTaskCompletion_userId_fkey";

-- DropForeignKey
ALTER TABLE "Routine" DROP CONSTRAINT "Routine_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Routine" DROP CONSTRAINT "Routine_userId_fkey";

-- DropForeignKey
ALTER TABLE "RoutineStep" DROP CONSTRAINT "RoutineStep_routineId_fkey";

-- DropForeignKey
ALTER TABLE "RoutineStepCheck" DROP CONSTRAINT "RoutineStepCheck_stepId_fkey";

-- DropForeignKey
ALTER TABLE "RoutineStepCheck" DROP CONSTRAINT "RoutineStepCheck_userId_fkey";

-- DropForeignKey
ALTER TABLE "Task" DROP CONSTRAINT "Task_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Task" DROP CONSTRAINT "Task_userId_fkey";

-- DropForeignKey
ALTER TABLE "Workout" DROP CONSTRAINT "Workout_areaId_fkey";

-- DropForeignKey
ALTER TABLE "Workout" DROP CONSTRAINT "Workout_userId_fkey";

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "householdId" TEXT;

-- AlterTable
ALTER TABLE "UserSettings" DROP COLUMN "monthlyBudgetCents",
DROP COLUMN "privateMode",
DROP COLUMN "weekStartsOn",
ADD COLUMN     "avatarBody" TEXT NOT NULL DEFAULT 'f',
ADD COLUMN     "avatarClothes" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "avatarFace" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "avatarHair" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "avatarSkin" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "kcalGoal" INTEGER NOT NULL DEFAULT 1800;

-- DropTable
DROP TABLE "Area";

-- DropTable
DROP TABLE "Book";

-- DropTable
DROP TABLE "Chore";

-- DropTable
DROP TABLE "ChoreLog";

-- DropTable
DROP TABLE "Expense";

-- DropTable
DROP TABLE "ExpenseCategory";

-- DropTable
DROP TABLE "Metric";

-- DropTable
DROP TABLE "MetricEntry";

-- DropTable
DROP TABLE "ReadingLog";

-- DropTable
DROP TABLE "RecurringTask";

-- DropTable
DROP TABLE "RecurringTaskCompletion";

-- DropTable
DROP TABLE "Routine";

-- DropTable
DROP TABLE "RoutineStep";

-- DropTable
DROP TABLE "RoutineStepCheck";

-- DropTable
DROP TABLE "Task";

-- DropTable
DROP TABLE "Workout";

-- DropEnum
DROP TYPE "BookStatus";

-- DropEnum
DROP TYPE "Frequency";

-- CreateTable
CREATE TABLE "Household" (
    "id" TEXT NOT NULL,
    "inviteCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Household_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Food" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kcalPer100g" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Food_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MealEntry" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "slot" "MealSlot" NOT NULL,
    "foodId" TEXT,
    "name" TEXT NOT NULL,
    "grams" INTEGER,
    "kcal" INTEGER NOT NULL,
    "eaten" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MealEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShoppingItem" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShoppingItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeightEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "kgTenths" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeightEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoveEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "activity" TEXT NOT NULL,
    "amount" INTEGER,
    "unit" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MoveEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Household_inviteCode_key" ON "Household"("inviteCode");

-- CreateIndex
CREATE UNIQUE INDEX "Food_householdId_name_key" ON "Food"("householdId", "name");

-- CreateIndex
CREATE INDEX "MealEntry_userId_date_idx" ON "MealEntry"("userId", "date");

-- CreateIndex
CREATE INDEX "ShoppingItem_householdId_idx" ON "ShoppingItem"("householdId");

-- CreateIndex
CREATE UNIQUE INDEX "WeightEntry_userId_date_key" ON "WeightEntry"("userId", "date");

-- CreateIndex
CREATE INDEX "MoveEntry_userId_date_idx" ON "MoveEntry"("userId", "date");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Food" ADD CONSTRAINT "Food_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealEntry" ADD CONSTRAINT "MealEntry_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealEntry" ADD CONSTRAINT "MealEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MealEntry" ADD CONSTRAINT "MealEntry_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "Food"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeightEntry" ADD CONSTRAINT "WeightEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MoveEntry" ADD CONSTRAINT "MoveEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
