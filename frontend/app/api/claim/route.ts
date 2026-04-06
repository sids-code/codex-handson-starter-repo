import { NextResponse } from "next/server";
import { z } from "zod";

import { getServerAuthSession } from "@/lib/auth";
import { claimCodeForViewer, getViewerContext, logSystemError } from "@/lib/claims";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  slackUsername: z.string().max(80).optional(),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  const viewer = getViewerContext(session);

  if (!viewer) {
    return NextResponse.json(
      {
        state: "signed_out",
        message: "You must sign in before claiming a code.",
      },
      { status: 401 },
    );
  }

  let body: z.infer<typeof requestSchema>;

  try {
    const payload = await request.json();
    const parsed = requestSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json(
        {
          state: "system_error",
          message: "Invalid request payload.",
        },
        { status: 400 },
      );
    }
    body = parsed.data;
  } catch {
    return NextResponse.json(
      {
        state: "system_error",
        message: "Malformed JSON payload.",
      },
      { status: 400 },
    );
  }

  try {
    const result = await claimCodeForViewer({
      viewer,
      slackUsername: body.slackUsername,
    });

    const statusCode =
      result.state === "unauthorized"
        ? 403
        : result.state === "no_codes_left"
          ? 409
          : 200;

    return NextResponse.json(result, { status: statusCode });
  } catch (error) {
    await logSystemError({
      viewer,
      action: "claim_error",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });

    return NextResponse.json(
      {
        state: "system_error",
        message: "Something went wrong while claiming your code.",
      },
      { status: 500 },
    );
  }
}
