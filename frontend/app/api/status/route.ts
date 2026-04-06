import { NextResponse } from "next/server";

import { getServerAuthSession } from "@/lib/auth";
import { getClaimStatus, getViewerContext, logSystemError } from "@/lib/claims";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerAuthSession();
  const viewer = getViewerContext(session);

  if (!viewer) {
    return NextResponse.json({
      state: "signed_out",
      message: "Please sign in with an approved provider.",
    });
  }

  try {
    const status = await getClaimStatus(viewer);
    return NextResponse.json(status);
  } catch (error) {
    await logSystemError({
      viewer,
      action: "status_error",
      errorMessage: error instanceof Error ? error.message : "Unknown error",
    });

    return NextResponse.json(
      {
        state: "system_error",
        message: "Unable to load your claim status right now.",
      },
      { status: 500 },
    );
  }
}
