import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { VIEW_DEFINITIONS } from "@/lib/views";
import { imagePromptFactory } from "@/lib/promptFactory";
import { getDesignSet, upsertImage } from "@/lib/storage";
import { ImageAsset } from "@/types";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const regenSchema = z.object({
  view: z.enum(["hero", "side", "back", "macroSetting", "macroDetail", "lifestyle"]),
});

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  try {
    const data = regenSchema.parse(await req.json());
    const design = await getDesignSet(params.id);
    if (!design) return NextResponse.json({ error: "Design not found" }, { status: 404 });

    const viewDef = VIEW_DEFINITIONS.find((v) => v.key === data.view);
    if (!viewDef) return NextResponse.json({ error: "Unknown view" }, { status: 400 });

    const prompt = imagePromptFactory(design, viewDef);

    const result = await openai.images.generate({
      model: "gpt-image-1",
      prompt,
      size: "1024x1024",
      n: 1,
    });

    const base64 = result.data[0].b64_json;
    if (!base64) throw new Error("Image generation failed");
    const buffer = Buffer.from(base64, "base64");

    const fileName = `${viewDef.key}-${Date.now()}.png`;
    const dir = path.join(process.cwd(), "public", "generated", design.id);
    await ensureDir(dir);
    const filePath = path.join(dir, fileName);
    await fs.writeFile(filePath, buffer);

    const imageUrl = `/generated/${design.id}/${fileName}`;

    const existing = design.images.find((img) => img.view === data.view);

    const newImage: ImageAsset = {
      id: existing?.id ?? randomUUID(),
      view: viewDef.key,
      label: viewDef.label,
      url: imageUrl,
      promptUsed: prompt,
      createdAt: new Date().toISOString(),
    };
    if (existing) {
      try {
        const oldPath = path.join(process.cwd(), "public", existing.url.replace(/^\//, ""));
        await fs.unlink(oldPath);
      } catch (err) {
        console.warn("Unable to delete previous image", err);
      }
    }

    const updated = await upsertImage(design.id, newImage);
    if (!updated) return NextResponse.json({ error: "Unable to update design" }, { status: 500 });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("Regenerate error", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    return NextResponse.json({ error: "Unable to regenerate view" }, { status: 500 });
  }
}
