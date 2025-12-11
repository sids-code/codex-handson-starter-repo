import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";
import archiver from "archiver";
import { PassThrough } from "stream";
import { getDesignSet } from "@/lib/storage";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const design = await getDesignSet(params.id);
  if (!design) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const stream = new PassThrough();
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("error", (err) => {
    throw err;
  });
  archive.pipe(stream);

  for (const image of design.images) {
    const filePath = path.join(process.cwd(), "public", image.url.replace(/^\//, ""));
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: `${image.label.replace(/\s+/g, "_")}.png` });
    }
  }
  await archive.finalize();

  return new NextResponse(stream as any, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${params.id}.zip"`,
    },
  });
}
