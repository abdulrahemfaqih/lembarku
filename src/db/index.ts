import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  // Izinkan proses build Next.js berjalan tanpa DATABASE_URL asli.
  const connectionString =
    url && url.length > 0
      ? url
      : "postgresql://placeholder:placeholder@localhost/placeholder";
  const sql = neon(connectionString);
  return drizzle({ client: sql, schema });
}

type DbInstance = ReturnType<typeof createDb>;

let cachedDb: DbInstance | null = null;

export const db: DbInstance = new Proxy({} as DbInstance, {
  get(_target, prop, receiver) {
    if (!cachedDb) {
      cachedDb = createDb();
    }
    const value = Reflect.get(cachedDb, prop, receiver);
    return typeof value === "function" ? value.bind(cachedDb) : value;
  },
});
