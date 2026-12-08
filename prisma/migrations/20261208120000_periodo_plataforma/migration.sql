-- CreateEnum
CREATE TYPE "Plataforma" AS ENUM ('UBER', 'DIDI', 'INDRIVE', 'VARIAS');

-- AlterTable
ALTER TABLE "Periodo" ADD COLUMN     "plataforma" "Plataforma";
