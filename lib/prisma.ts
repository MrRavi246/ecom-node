import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { loadEnv } from "./env";

const env = loadEnv();
const databaseUrl = new URL(env.DATABASE_URL);
const database = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ""));

if (!database) {
  throw new Error("DATABASE_URL must include a database name");
}

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaMariaDb({
      host: databaseUrl.hostname === "localhost" ? "127.0.0.1" : databaseUrl.hostname,
      port: Number(databaseUrl.port || 3306),
      user: decodeURIComponent(databaseUrl.username),
      password: decodeURIComponent(databaseUrl.password),
      database,
      connectionLimit: 5,
      allowPublicKeyRetrieval: true,
    }),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
