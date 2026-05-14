/**
 * src/lib/prisma.ts
 * Singleton do PrismaClient para Next.js (Server Components + API Routes).
 * Usa o adaptador @prisma/adapter-pg (pg nativo via TCP/SSL) que funciona
 * corretamente em ambientes Node.js como o Next.js server-side.
 */

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Evita múltiplas instâncias em dev (hot reload)
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });
  const adapter = new PrismaPg(pool);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new PrismaClient({ adapter } as any);
}

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
