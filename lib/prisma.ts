import net from "node:net";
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

if (process.env.NEXT_PHASE !== "phase-production-build") {
  console.info(
    `[prisma] MySQL target: ${socketPath ? `socket:${socketPath}` : `${host}:${port}`}/${database} (user: ${user || "(empty)"})`,
  );
  if (!socketPath) {
    const probe = net.createConnection({ host, port, timeout: 3000 });
    probe.on("connect", () => {
      console.info(`[prisma] TCP probe to ${host}:${port} succeeded (check credentials/SSL/DB name if pool still fails)`);
      probe.destroy();
    });
    probe.on("timeout", () => {
      console.error(`[prisma] TCP probe to ${host}:${port} timed out`);
      probe.destroy();
    });
    probe.on("error", (err) => {
      console.error(`[prisma] TCP probe to ${host}:${port} failed:`, err.message);
    });
  }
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
