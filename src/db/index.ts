import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim();

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL belum diset. Tambahkan connection string Neon di .env.local (lokal) atau Environment Variables Vercel.",
  );
}

export const sqlClient = neon(databaseUrl);

export const db = drizzle(sqlClient, { schema });
