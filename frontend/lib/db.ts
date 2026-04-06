import postgres from "postgres";

import { appEnv } from "@/lib/env";

declare global {
  // eslint-disable-next-line no-var
  var __brevilleGiveawaySql: postgres.Sql | undefined;
}

function resolveSslMode(databaseUrl: string) {
  const isLocal = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
  return isLocal ? false : "require";
}

export function getDb() {
  if (!appEnv.databaseUrl) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!global.__brevilleGiveawaySql) {
    global.__brevilleGiveawaySql = postgres(appEnv.databaseUrl, {
      max: 5,
      idle_timeout: 20,
      connect_timeout: 10,
      ssl: resolveSslMode(appEnv.databaseUrl),
      prepare: false,
    });
  }

  return global.__brevilleGiveawaySql;
}
