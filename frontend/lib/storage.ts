import fs from "fs/promises";
import path from "path";
import { DesignSet, ImageAsset } from "@/types";

const STORE_PATH = path.join(process.cwd(), "data", "designs.json");

async function ensureStore() {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true });
  try {
    await fs.access(STORE_PATH);
  } catch {
    await fs.writeFile(STORE_PATH, JSON.stringify({ designs: [] }, null, 2));
  }
}

async function readStore(): Promise<DesignSet[]> {
  await ensureStore();
  const raw = await fs.readFile(STORE_PATH, "utf-8");
  try {
    const parsed = JSON.parse(raw);
    return parsed.designs ?? [];
  } catch {
    return [];
  }
}

async function writeStore(designs: DesignSet[]) {
  await ensureStore();
  await fs.writeFile(STORE_PATH, JSON.stringify({ designs }, null, 2));
}

export async function saveDesignSet(design: DesignSet) {
  const designs = await readStore();
  const filtered = designs.filter((d) => d.id !== design.id);
  await writeStore([design, ...filtered]);
}

export async function listDesignSets() {
  const designs = await readStore();
  return designs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function getDesignSet(id: string) {
  const designs = await readStore();
  return designs.find((d) => d.id === id) ?? null;
}

export async function updateDesignSet(id: string, updater: (design: DesignSet) => DesignSet) {
  const designs = await readStore();
  const idx = designs.findIndex((d) => d.id === id);
  if (idx === -1) return null;
  const updated = updater(designs[idx]);
  designs[idx] = updated;
  await writeStore(designs);
  return updated;
}

export async function upsertImage(designId: string, image: ImageAsset) {
  return updateDesignSet(designId, (design) => {
    const others = design.images.filter((img) => img.view !== image.view);
    return { ...design, images: [image, ...others] };
  });
}
