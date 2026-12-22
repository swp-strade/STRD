import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@prisma/client";
import { cache } from "react";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to connect to Neon");
  }

  const adapter = new PrismaNeon({ connectionString });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

// Cloudflare Workers isolate requests. A Neon adapter/client must never be
// shared globally between different requests because its underlying I/O
// objects belong to the request that created them. React cache scopes this
// client to the current server request while allowing reuse within that
// request (including multiple queries and transactions).
export const getDb = cache(createPrismaClient);

// Preserve existing db.model.* call sites while resolving the client lazily,
// so importing route modules remains safe during Next.js build-time collection.
export const db = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getDb();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
