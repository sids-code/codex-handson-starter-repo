import fs from "fs";
import path from "path";

import * as XLSX from "xlsx";
import { z } from "zod";

import { getDb } from "../lib/db";
import { normalizeEmail, normalizeSlackUsername } from "../lib/identity";

const acceptedStatuses = ["available", "claimed", "disabled"] as const;

type CouponStatus = (typeof acceptedStatuses)[number];

type ParsedRow = {
  line: number;
  code: string;
  codeStatus: CouponStatus;
  email: string | null;
  slackUsername: string | null;
  authProvider: string;
  claimedAt: Date | null;
  importBatch: string | null;
  notes: string | null;
};

const rawRowSchema = z.object({
  code: z.string().min(1),
  code_status: z.string().optional(),
  email: z.string().optional(),
  slack_username: z.string().optional(),
  auth_provider: z.string().optional(),
  claimed_at: z.string().optional(),
  import_batch: z.string().optional(),
  notes: z.string().optional(),
});

function normalizeHeader(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, "_");
}

function normalizeCell(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  return String(value).trim();
}

function inferStatus(codeStatus: string | undefined, email: string | null, claimedAt: Date | null): CouponStatus {
  const normalized = (codeStatus ?? "").trim().toLowerCase();

  if (acceptedStatuses.includes(normalized as CouponStatus)) {
    return normalized as CouponStatus;
  }

  if (email || claimedAt) {
    return "claimed";
  }

  return "available";
}

function parseDateOrNull(value: string | undefined, line: number) {
  if (!value?.trim()) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Line ${line}: claimed_at must be a valid date/time`);
  }

  return parsed;
}

function toBooleanFlag(args: string[], option: string) {
  return args.includes(option);
}

export function parseImportFile(filePath: string, fallbackBatch: string) {
  const absolutePath = path.resolve(filePath);
  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Import file not found: ${absolutePath}`);
  }

  const workbook = XLSX.readFile(absolutePath, { cellDates: false, raw: false });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error("Spreadsheet has no worksheets");
  }

  const firstSheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: "",
  });

  const normalizedRows = rows.map((row) => {
    const normalized: Record<string, string> = {};
    for (const [key, value] of Object.entries(row)) {
      normalized[normalizeHeader(key)] = normalizeCell(value);
    }
    return normalized;
  });

  const seenCodes = new Set<string>();
  const parsedRows: ParsedRow[] = [];

  normalizedRows.forEach((row, index) => {
    const line = index + 2;
    const parsedRaw = rawRowSchema.safeParse(row);

    if (!parsedRaw.success) {
      throw new Error(`Line ${line}: malformed row`);
    }

    const code = parsedRaw.data.code.trim();
    if (!code) {
      throw new Error(`Line ${line}: code is required`);
    }

    const normalizedCode = code.toUpperCase();
    if (seenCodes.has(normalizedCode)) {
      throw new Error(`Line ${line}: duplicate code ${normalizedCode}`);
    }
    seenCodes.add(normalizedCode);

    const email = normalizeEmail(parsedRaw.data.email);
    const normalizedEmail = email || null;
    const claimedAt = parseDateOrNull(parsedRaw.data.claimed_at, line);
    const status = inferStatus(parsedRaw.data.code_status, normalizedEmail, claimedAt);

    if (status === "claimed" && !normalizedEmail) {
      throw new Error(`Line ${line}: claimed rows must include email`);
    }

    parsedRows.push({
      line,
      code: normalizedCode,
      codeStatus: status,
      email: normalizedEmail,
      slackUsername: normalizeSlackUsername(parsedRaw.data.slack_username),
      authProvider: parsedRaw.data.auth_provider?.trim() || "import",
      claimedAt: status === "claimed" ? claimedAt ?? new Date() : null,
      importBatch: parsedRaw.data.import_batch?.trim() || fallbackBatch || null,
      notes: parsedRaw.data.notes?.trim() || null,
    });
  });

  return parsedRows;
}

async function upsertUserForClaim(tx: any, row: ParsedRow) {
  if (!row.email) {
    return null;
  }

  const users = await tx<{ id: string }[]>`
    INSERT INTO users (email, slack_username, auth_provider, auth_subject)
    VALUES (${row.email}, ${row.slackUsername}, ${row.authProvider}, ${row.email})
    ON CONFLICT (email)
    DO UPDATE SET
      slack_username = COALESCE(EXCLUDED.slack_username, users.slack_username),
      auth_provider = EXCLUDED.auth_provider,
      auth_subject = COALESCE(EXCLUDED.auth_subject, users.auth_subject),
      updated_at = NOW()
    RETURNING id
  `;

  return users[0]?.id ?? null;
}

export async function importRows(options: {
  rows: ParsedRow[];
  dryRun: boolean;
}) {
  const summary = {
    totalRows: options.rows.length,
    available: 0,
    claimed: 0,
    disabled: 0,
    insertedOrUpdated: 0,
  };

  options.rows.forEach((row) => {
    summary[row.codeStatus] += 1;
  });

  if (options.dryRun) {
    return summary;
  }

  const db = getDb();

  await db.begin(async (tx) => {
    for (const row of options.rows) {
      const assignedUserId = row.codeStatus === "claimed" ? await upsertUserForClaim(tx, row) : null;

      const existing = await tx<
        {
          id: number;
          assigned_to: string | null;
        }[]
      >`
        SELECT id, assigned_to
        FROM coupon_codes
        WHERE code = ${row.code}
        LIMIT 1
      `;

      if (existing[0]?.assigned_to && row.codeStatus === "claimed" && existing[0].assigned_to !== assignedUserId) {
        throw new Error(
          `Line ${row.line}: code ${row.code} is already assigned to a different user and cannot be reassigned by import`,
        );
      }

      await tx`
        INSERT INTO coupon_codes (code, code_status, assigned_to, claimed_at, import_batch, notes)
        VALUES (
          ${row.code},
          ${row.codeStatus},
          ${assignedUserId},
          ${row.claimedAt},
          ${row.importBatch},
          ${row.notes}
        )
        ON CONFLICT (code)
        DO UPDATE SET
          code_status = EXCLUDED.code_status,
          assigned_to = EXCLUDED.assigned_to,
          claimed_at = EXCLUDED.claimed_at,
          import_batch = COALESCE(EXCLUDED.import_batch, coupon_codes.import_batch),
          notes = COALESCE(EXCLUDED.notes, coupon_codes.notes),
          updated_at = NOW()
      `;

      summary.insertedOrUpdated += 1;
    }
  });

  return summary;
}

export function parseCliArgs(argv: string[]) {
  const fileArgIndex = argv.findIndex((value) => value === "--file");
  const batchArgIndex = argv.findIndex((value) => value === "--batch");

  const filePath = fileArgIndex > -1 ? argv[fileArgIndex + 1] : "./data/sample-import.csv";
  const batch = batchArgIndex > -1 ? argv[batchArgIndex + 1] : `manual-${new Date().toISOString().slice(0, 10)}`;

  return {
    filePath,
    batch,
    dryRun: toBooleanFlag(argv, "--dry-run"),
  };
}
