import { randomUUID } from "crypto";

import type { Session } from "next-auth";

import { getDb } from "@/lib/db";
import { isAdminEmail, isAuthorizedEmail } from "@/lib/env";
import { normalizeEmail, normalizeSlackUsername } from "@/lib/identity";

export type ClaimState =
  | "eligible"
  | "already_claimed"
  | "assigned"
  | "no_codes_left"
  | "unauthorized"
  | "system_error";

export type ClaimStatusResponse = {
  state: Exclude<ClaimState, "assigned">;
  email: string;
  slackUsername: string | null;
  code?: string;
  claimedAt?: string;
  remainingCodes?: number;
};

export type ClaimResponse = {
  state: Exclude<ClaimState, "eligible">;
  email: string;
  slackUsername: string | null;
  code?: string;
  claimedAt?: string;
};

type ViewerContext = {
  email: string;
  authProvider: string;
  authSubject: string;
  slackUsername: string | null;
  isAdmin: boolean;
};

type UserRow = {
  id: string;
};

export function getViewerContext(session: Session | null): ViewerContext | null {
  if (!session?.user?.email) {
    return null;
  }

  const email = normalizeEmail(session.user.email);
  if (!email) {
    return null;
  }

  return {
    email,
    authProvider: session.user.authProvider ?? "unknown",
    authSubject: session.user.authSubject ?? email,
    slackUsername: normalizeSlackUsername(session.user.slackUsername),
    isAdmin: isAdminEmail(email),
  };
}

async function fetchAssignedCodeByEmail(email: string) {
  const db = getDb();
  const rows = await db<
    {
      code: string;
      claimed_at: Date | null;
      slack_username: string | null;
    }[]
  >`
    SELECT c.code, c.claimed_at, u.slack_username
    FROM coupon_codes c
    JOIN users u ON u.id = c.assigned_to
    WHERE u.email = ${email}
    LIMIT 1
  `;

  return rows[0] ?? null;
}

async function getRemainingCodes() {
  const db = getDb();
  const rows = await db<{ remaining: number }[]>`
    SELECT COUNT(*)::int AS remaining
    FROM coupon_codes
    WHERE code_status = 'available' AND assigned_to IS NULL
  `;

  return rows[0]?.remaining ?? 0;
}

async function createAuditLog(params: {
  userId: string | null;
  couponCodeId: number | null;
  action: string;
  authProvider: string;
  requestId: string;
  details?: Record<string, unknown>;
}) {
  const db = getDb();
  await db`
    INSERT INTO claim_audit_log (user_id, coupon_code_id, action, auth_provider, request_id, details)
    VALUES (
      ${params.userId},
      ${params.couponCodeId},
      ${params.action},
      ${params.authProvider},
      ${params.requestId},
      ${JSON.stringify(params.details ?? {})}::jsonb
    )
  `;
}

export async function getClaimStatus(viewer: ViewerContext): Promise<ClaimStatusResponse> {
  if (!isAuthorizedEmail(viewer.email)) {
    return {
      state: "unauthorized",
      email: viewer.email,
      slackUsername: viewer.slackUsername,
    };
  }

  const existing = await fetchAssignedCodeByEmail(viewer.email);
  if (existing) {
    return {
      state: "already_claimed",
      email: viewer.email,
      slackUsername: existing.slack_username ?? viewer.slackUsername,
      code: existing.code,
      claimedAt: existing.claimed_at?.toISOString(),
      remainingCodes: viewer.isAdmin ? await getRemainingCodes() : undefined,
    };
  }

  const remaining = await getRemainingCodes();
  if (remaining === 0) {
    return {
      state: "no_codes_left",
      email: viewer.email,
      slackUsername: viewer.slackUsername,
      remainingCodes: viewer.isAdmin ? 0 : undefined,
    };
  }

  return {
    state: "eligible",
    email: viewer.email,
    slackUsername: viewer.slackUsername,
    remainingCodes: viewer.isAdmin ? remaining : undefined,
  };
}

export async function claimCodeForViewer(input: {
  viewer: ViewerContext;
  slackUsername?: string;
}): Promise<ClaimResponse> {
  const { viewer } = input;
  const normalizedSlack = normalizeSlackUsername(input.slackUsername) ?? viewer.slackUsername;

  if (!isAuthorizedEmail(viewer.email)) {
    return {
      state: "unauthorized",
      email: viewer.email,
      slackUsername: normalizedSlack,
    };
  }

  const db = getDb();
  const requestId = randomUUID();

  return db.begin(async (tx) => {
    const upsertedUser = await tx<UserRow[]>`
      INSERT INTO users (email, slack_username, auth_provider, auth_subject)
      VALUES (
        ${viewer.email},
        ${normalizedSlack},
        ${viewer.authProvider},
        ${viewer.authSubject}
      )
      ON CONFLICT (email)
      DO UPDATE SET
        slack_username = COALESCE(EXCLUDED.slack_username, users.slack_username),
        auth_provider = EXCLUDED.auth_provider,
        auth_subject = EXCLUDED.auth_subject,
        updated_at = NOW()
      RETURNING id
    `;

    const userId = upsertedUser[0]?.id;

    if (!userId) {
      throw new Error("Unable to resolve user record");
    }

    await tx`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;

    const existing = await tx<
      {
        id: number;
        code: string;
        claimed_at: Date | null;
      }[]
    >`
      SELECT id, code, claimed_at
      FROM coupon_codes
      WHERE assigned_to = ${userId}
      LIMIT 1
    `;

    if (existing.length > 0) {
      const found = existing[0];

      await tx`
        INSERT INTO claim_audit_log (user_id, coupon_code_id, action, auth_provider, request_id, details)
        VALUES (
          ${userId},
          ${found.id},
          'claim_existing',
          ${viewer.authProvider},
          ${requestId},
          ${JSON.stringify({ reason: "already_assigned" })}::jsonb
        )
      `;

      return {
        state: "already_claimed",
        email: viewer.email,
        slackUsername: normalizedSlack,
        code: found.code,
        claimedAt: found.claimed_at?.toISOString(),
      } satisfies ClaimResponse;
    }

    const claimed = await tx<
      {
        id: number;
        code: string;
        claimed_at: Date;
      }[]
    >`
      WITH next_code AS (
        SELECT id
        FROM coupon_codes
        WHERE code_status = 'available' AND assigned_to IS NULL
        ORDER BY id
        FOR UPDATE SKIP LOCKED
        LIMIT 1
      )
      UPDATE coupon_codes c
      SET code_status = 'claimed', assigned_to = ${userId}, claimed_at = NOW()
      FROM next_code
      WHERE c.id = next_code.id
      RETURNING c.id, c.code, c.claimed_at
    `;

    if (claimed.length === 0) {
      await tx`
        INSERT INTO claim_audit_log (user_id, coupon_code_id, action, auth_provider, request_id, details)
        VALUES (
          ${userId},
          NULL,
          'claim_exhausted',
          ${viewer.authProvider},
          ${requestId},
          ${JSON.stringify({ reason: "no_codes_remaining" })}::jsonb
        )
      `;

      return {
        state: "no_codes_left",
        email: viewer.email,
        slackUsername: normalizedSlack,
      } satisfies ClaimResponse;
    }

    const assigned = claimed[0];

    await tx`
      INSERT INTO claim_audit_log (user_id, coupon_code_id, action, auth_provider, request_id, details)
      VALUES (
        ${userId},
        ${assigned.id},
        'claim_assigned',
        ${viewer.authProvider},
        ${requestId},
        ${JSON.stringify({ assignedAt: assigned.claimed_at.toISOString() })}::jsonb
      )
    `;

    return {
      state: "assigned",
      email: viewer.email,
      slackUsername: normalizedSlack,
      code: assigned.code,
      claimedAt: assigned.claimed_at.toISOString(),
    } satisfies ClaimResponse;
  });
}

export async function logSystemError(params: {
  viewer: ViewerContext | null;
  action: string;
  errorMessage: string;
}) {
  try {
    await createAuditLog({
      userId: null,
      couponCodeId: null,
      action: params.action,
      authProvider: params.viewer?.authProvider ?? "unknown",
      requestId: randomUUID(),
      details: {
        email: params.viewer?.email ?? null,
        error: params.errorMessage,
      },
    });
  } catch {
    // Intentionally ignored to prevent recursive failures in route handlers.
  }
}
