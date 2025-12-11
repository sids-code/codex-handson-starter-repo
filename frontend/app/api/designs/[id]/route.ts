import { NextResponse } from "next/server";
import { getDesignSet } from "@/lib/storage";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const design = await getDesignSet(params.id);
  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(design);
}
