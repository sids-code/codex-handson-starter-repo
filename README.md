# Titan Jewelry Design Studio

A production-quality sample web app that turns creative prompts into ecommerce-ready jewelry design images. It generates multi-angle views, macro close-ups, and optional lifestyle shots, keeps each "design set" with metadata for easy recall, and offers per-image or zip downloads.

## Features
- **Prompt builder** with product, metal, stone, style, brand cues, ornamentation slider, and lifestyle toggle.
- **Image set generation** for hero, side, back, macro (setting + hallmark), and optional lifestyle shots using OpenAI's `gpt-image-1` model.
- **Result actions**: open modal, download PNG, copy prompt, and regenerate a single view.
- **History panel**: instantly restore previous design sets from lightweight JSON storage.
- **Zip export**: download the full set as a compressed archive.

## Tech stack
- Next.js (App Router) + TypeScript
- Tailwind CSS for styling
- OpenAI Images API (`gpt-image-1`)
- File-based JSON storage (`frontend/data/designs.json`) plus on-disk PNG assets in `frontend/public/generated/`

## Setup
1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Environment variables**
   Create `frontend/.env` and add your API key:
   ```bash
   OPENAI_API_KEY="sk-..."
   ```

3. **Run the app**
   ```bash
   cd frontend
   npm run dev
   ```
   Then open `http://localhost:3000`.

## How generation works
- The prompt builder collects structured selections and a freeform creative brief.
- `imagePromptFactory()` translates the inputs into consistent, catalog-ready prompts per view: white background, photorealistic studio lighting, view-specific camera notes, and safety language (no logos or faces).
- The `/api/generate` route calls OpenAI in parallel (with graceful retries for rate limits), saves PNGs to `public/generated/<designId>/`, and records metadata + prompts in JSON.
- Individual views can be refreshed through `/api/designs/[id]/regenerate` without re-running the entire set.
- `Download all` streams a zip built on-the-fly from the stored PNGs.

## Persistence
- Design metadata is stored in `frontend/data/designs.json` (auto-created on first run).
- Images are written to `frontend/public/generated/<designId>/<view>.png` and served statically for download.

## Sample prompts for Titan use cases
- `Bridal kundan-inspired necklace set, modern silhouette, pearl accents`
- `Everyday minimal diamond studs, bezel setting, white gold`
- `Statement cocktail ring, geometric, emerald centerpiece, art deco`

## Notes
- Ensure `OPENAI_API_KEY` is set; requests will fail without it.
- The existing `backend/utils.py` contains image helpers from the starter kit but the Next.js app uses its own API routes for generation.
