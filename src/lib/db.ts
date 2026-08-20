import { PrismaClient } from "@/generated/prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
}

function createPrismaClient() {
  // Neon speaks Postgres over WebSockets, which plain `pg` cannot do; a local or
  // self-hosted Postgres needs the regular TCP driver instead.
  const adapter = connectionString!.includes("neon.tech")
    ? new PrismaNeon({ connectionString: connectionString! })
    : new PrismaPg({ connectionString: connectionString! });

  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createPrismaClient>;
};

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

// Hot reload in dev would otherwise open a new pool on every edit.
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
