import { importRows, parseCliArgs, parseImportFile } from "./import-utils";

async function main() {
  const args = parseCliArgs(process.argv.slice(2));

  const rows = parseImportFile(args.filePath, args.batch);
  const summary = await importRows({ rows, dryRun: args.dryRun });

  console.log("Breville coupon import summary:");
  console.table(summary);

  if (args.dryRun) {
    console.log("Dry run complete. No database writes were performed.");
  }
}

main().catch((error) => {
  console.error("Import failed:");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
