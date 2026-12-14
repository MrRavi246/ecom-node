import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { loadEnv } from "./env";

const env = loadEnv();
const databaseUrl = new URL(env.DATABASE_URL);
const database = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, ""));

if (!database) {
  throw new Error("DATABASE_URL must include a database name");
}

const host = databaseUrl.hostname === "localhost" ? "127.0.0.1" : databaseUrl.hostname;
const port = Number(databaseUrl.port || 3306);
const user = decodeURIComponent(databaseUrl.username);
const socketPath = databaseUrl.searchParams.get("socket") || undefined;

if (process.env.NEXT_PHASE !== "phase-production-build") {
  console.info(
    `[prisma] MySQL target: ${socketPath ? `socket:${socketPath}` : `${host}:${port}`}/${database} (user: ${user || "(empty)"})`,
  );
}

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
      },
      {
        database,
        onConnectionError: (err) => {
          console.error("[prisma] MySQL connection error:", err.code, err.message);
        },
      },
    ),
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
