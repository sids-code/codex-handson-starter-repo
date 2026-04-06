# Breville Coupon Spreadsheet Schema

The import script accepts `.xlsx` or `.csv` files and reads the **first worksheet**.

## Required column

| Column | Type | Notes |
| --- | --- | --- |
| `code` | string | Required and unique per row. Example: `BRV-OPENAI-001` |

## Optional columns

| Column | Type | Notes |
| --- | --- | --- |
| `code_status` | enum | `available`, `claimed`, or `disabled`. If omitted, status is inferred. |
| `email` | string | Required when status resolves to `claimed`. |
| `slack_username` | string | Stored on the user profile (optional). |
| `auth_provider` | string | Defaults to `import`. |
| `claimed_at` | date-time | ISO-8601 strongly recommended. Defaults to `now()` if claimed without timestamp. |
| `import_batch` | string | Batch label for traceability. |
| `notes` | string | Freeform notes for operations/audit context. |

## Inference rules

- If `code_status` is omitted and either `email` or `claimed_at` is populated, status becomes `claimed`.
- If `code_status` is omitted and no claim metadata exists, status becomes `available`.
- Claimed rows without `email` are rejected.
- Duplicate `code` rows in the same spreadsheet are rejected.

## Dry run

Use `--dry-run` to validate rows without writing to the database.

```bash
npm run import:coupons -- --file ./data/my-codes.xlsx --batch q2-2026 --dry-run
```
