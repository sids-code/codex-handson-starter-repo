import path from "path";

import { importRows, parseImportFile } from "./import-utils";

async function main() {
  const samplePath = path.resolve("./data/sample-import.csv");
  const rows = parseImportFile(samplePath, `seed-${new Date().toISOString().slice(0, 10)}`);

  const summary = await importRows({ rows, dryRun: false });

  console.log("Mock data seeded successfully.");
  console.table(summary);
}

main().catch((error) => {
  console.error("Seed failed:");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
