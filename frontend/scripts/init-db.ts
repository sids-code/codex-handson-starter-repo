import fs from "fs";
import path from "path";

import { getDb } from "../lib/db";

async function main() {
  const schemaPath = path.resolve("./db/schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  const db = getDb();
  await db.unsafe(sql);

  console.log("Database schema initialized from db/schema.sql");
}

main().catch((error) => {
  console.error("Failed to initialize DB schema");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
