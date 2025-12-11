import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { imagePromptFactory } from "@/lib/promptFactory";
import { selectedViews } from "@/lib/views";
import { DesignSet, ImageAsset, ViewDefinition } from "@/types";
import { saveDesignSet } from "@/lib/storage";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const requestSchema = z.object({
  prompt: z.string().min(10, "Prompt should describe the desired jewelry."),
  productType: z.enum(["ring", "necklace", "earrings", "bracelet", "watch accessory"]),
  metal: z.enum(["yellow gold", "rose gold", "white gold", "platinum", "silver"]),
  stone: z.enum(["diamond", "ruby", "emerald", "sapphire", "pearl", "none"]),
  style: z.enum(["minimal", "traditional indian", "contemporary", "vintage", "avant-garde"]),
  brandCues: z.array(z.enum(["Tanishq", "CaratLane", "Titan", "Mia"])).default([]),
  ornamentationLevel: z.number().int().min(1).max(10),
  lifestyleShot: z.boolean(),
});

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

async function generateImage(
  designId: string,
  request: z.infer<typeof requestSchema>,
  view: ViewDefinition,
): Promise<ImageAsset> {
  const prompt = imagePromptFactory(request, view);

  const result = await openai.images.generate({
    model: "gpt-image-1",
    prompt,
    size: "1024x1024",
    n: 1,
  });

  const base64 = result.data[0].b64_json;
  if (!base64) throw new Error("Image generation failed");
  const buffer = Buffer.from(base64, "base64");

  const fileName = `${view.key}-${Date.now()}.png`;
  const dir = path.join(process.cwd(), "public", "generated", designId);
  await ensureDir(dir);
  const filePath = path.join(dir, fileName);
  await fs.writeFile(filePath, buffer);

  const imageUrl = `/generated/${designId}/${fileName}`;

  const now = new Date().toISOString();
  return {
    id: randomUUID(),
    view: view.key,
    label: view.label,
    url: imageUrl,
    promptUsed: prompt,
    createdAt: now,
  };
}

async function generateWithGracefulRetry(
  designId: string,
  request: z.infer<typeof requestSchema>,
  views: ViewDefinition[],
) {
  const attempts = await Promise.allSettled(
    views.map((view) => generateImage(designId, request, view)),
  );

  const results = attempts.map((result, index) => ({ result, view: views[index] }));
  const failures = results.filter((r) => r.result.status === "rejected");

  const finalImages = results
    .filter((r): r is { result: PromiseFulfilledResult<any>; view: ViewDefinition } =>
      r.result.status === "fulfilled",
    )
    .map((r) => r.result.value);

  for (const failure of failures) {
    const error = failure.result as PromiseRejectedResult;
    if ((error.reason as any)?.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    try {
      const recovered = await generateImage(designId, request, failure.view);
      finalImages.push(recovered);
    } catch (err) {
      console.error("Failed to recover generation", err);
      throw err;
    }
  }

  return finalImages;
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Missing OPENAI_API_KEY" }, { status: 500 });
  }

  try {
    const data = requestSchema.parse(await req.json());
    const views = selectedViews(data.lifestyleShot);

    const designId = randomUUID();
    const images = await generateWithGracefulRetry(designId, data, views);

    const designSet: DesignSet = {
      id: designId,
      prompt: data.prompt,
      productType: data.productType,
      metal: data.metal,
      stone: data.stone,
      style: data.style,
      brandCues: data.brandCues,
      ornamentationLevel: data.ornamentationLevel,
      lifestyleShot: data.lifestyleShot,
      createdAt: new Date().toISOString(),
      images,
    };

    await saveDesignSet(designSet);
    return NextResponse.json(designSet);
  } catch (error) {
    console.error("Generation error", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.flatten() }, { status: 400 });
    }
    return NextResponse.json({ error: "Unable to generate images" }, { status: 500 });
  }
}
