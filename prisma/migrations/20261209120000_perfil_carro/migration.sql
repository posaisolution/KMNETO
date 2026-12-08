-- CreateTable
CREATE TABLE "PerfilCarro" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "esRentado" BOOLEAN NOT NULL DEFAULT true,
    "rentaDia" DOUBLE PRECISION,
    "rentaSemana" DOUBLE PRECISION,
    "rendimientoKmPorLitro" DOUBLE PRECISION,
    "precioLitro" DOUBLE PRECISION,
    "celularDia" DOUBLE PRECISION,
    "celularSemana" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PerfilCarro_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PerfilCarro_userId_key" ON "PerfilCarro"("userId");

-- AddForeignKey
ALTER TABLE "PerfilCarro" ADD CONSTRAINT "PerfilCarro_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

