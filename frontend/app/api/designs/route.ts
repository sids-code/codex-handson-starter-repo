import { NextResponse } from "next/server";
import { listDesignSets } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const designs = await listDesignSets();
  return NextResponse.json(designs);
}
