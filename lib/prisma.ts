import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { loadEnv } from "./env";

const env = loadEnv();
const databaseUrl = new URL(env.DATABASE_URL);
const database = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ""));

if (!database) {
  throw new Error("DATABASE_URL must include a database name");
}

const host = databaseUrl.hostname;
const port = Number(databaseUrl.port || 3306);
const user = decodeURIComponent(databaseUrl.username);
const socketPath = databaseUrl.searchParams.get("socket") || undefined;

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaMariaDb(
      {
        host,
        port,
        user,
        password: decodeURIComponent(databaseUrl.password),
        database,
        ...(socketPath ? { socketPath } : {}),
        connectionLimit: 5,
        connectTimeout: 10000,
        allowPublicKeyRetrieval: true,
        collation: "UTF8MB4_UNICODE_CI",
        initSql: "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
      },
      {
        database,
        useTextProtocol: true,
        onConnectionError: (err) => {
          console.error("[prisma] MySQL connection error:", err.code, err.message);
        },
      },
    ),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
