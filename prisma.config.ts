// prisma.config.ts — Configuração Prisma v7 com adaptador Neon
// O adaptador Neon é usado pela CLI (migrations) via WebSocket
import "dotenv/config";
import { defineConfig, env } from "prisma/config";
import { Pool, neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import ws from "ws";

// Necessário para o adaptador Neon funcionar fora de edge runtimes (Node.js)
neonConfig.webSocketConstructor = ws;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
    adapter: () => {
      // Usa a URL direta (sem pooler) para migrations e seed
      const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL!;
      const pool = new Pool({ connectionString });
      return new PrismaNeon(pool);
    },
  },
});
