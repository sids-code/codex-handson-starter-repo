"use client";

import { useState } from "react";
import { Download, Loader2, Maximize2, RefreshCw, Copy } from "lucide-react";
import clsx from "clsx";
import { DesignSet, ImageAsset, ViewKey } from "@/types";
import { VIEW_DEFINITIONS } from "@/lib/views";

interface ImageGridProps {
  design: DesignSet | null;
  onRegenerate: (view: ViewKey) => Promise<void>;
  regeneratingView?: ViewKey | null;
}

export function ImageGrid({ design, onRegenerate, regeneratingView }: ImageGridProps) {
  const [activeImage, setActiveImage] = useState<ImageAsset | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!design) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-sm text-gray-600 shadow-sm">
        Upload a prompt to see generated design sets. Generated images will appear here as a grid with per-view actions.
      </div>
    );
  }

  const byView = VIEW_DEFINITIONS.filter((v) => v.includeByDefault || (design.lifestyleShot && v.key === "lifestyle"));

  const copyPrompt = async (prompt: string, id: string) => {
    await navigator.clipboard.writeText(prompt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-brand-accent">Results</p>
          <h3 className="text-lg font-semibold text-gray-900">Design set images</h3>
          <p className="text-sm text-gray-600">Download individual PNGs, copy prompts, or regenerate a view.</p>
        </div>
        <a
          href={`/api/designs/${design.id}/zip`}
          className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-3 py-2 text-sm font-semibold text-white shadow hover:bg-black"
        >
          <Download size={16} /> Download all (zip)
        </a>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {byView.map((view) => {
          const image = design.images.find((img) => img.view === view.key);
          return (
            <div key={view.key} className="group relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 shadow-sm">
              <div className="flex items-center justify-between px-3 py-2 text-sm font-semibold text-gray-800">
                <span>{view.label}</span>
                <span className="text-xs text-gray-500">{view.description}</span>
              </div>
              {image ? (
                <div className="relative">
                  <img
                    src={image.url}
                    alt={view.label}
                    className="h-64 w-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 opacity-0 transition group-hover:opacity-100">
                    <button
                      onClick={() => setActiveImage(image)}
                      className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-gray-800 shadow"
                    >
                      <Maximize2 size={14} /> Open
                    </button>
                    <a
                      href={image.url}
                      download
                      className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-gray-800 shadow"
                    >
                      <Download size={14} /> PNG
                    </a>
                    <button
                      onClick={() => copyPrompt(image.promptUsed, image.id)}
                      className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs font-semibold text-gray-800 shadow"
                    >
                      <Copy size={14} /> {copiedId === image.id ? "Copied" : "Copy prompt"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex h-64 items-center justify-center bg-gray-100 text-sm text-gray-500">
                  Awaiting generation
                </div>
              )}

              <div className="flex items-center justify-between border-t border-gray-200 bg-white px-3 py-2 text-sm">
                <button
                  onClick={() => onRegenerate(view.key)}
                  disabled={!!regeneratingView}
                  className={clsx(
                    "inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 font-semibold transition",
                    regeneratingView === view.key
                      ? "border-brand-primary bg-amber-50 text-brand-accent"
                      : "hover:border-brand-primary",
                  )}
                >
                  {regeneratingView === view.key ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw size={14} />
                  )}
                  {regeneratingView === view.key ? "Regenerating" : "Regenerate this view"}
                </button>
                {image && <span className="text-[11px] text-gray-500">{new Date(image.createdAt).toLocaleString()}</span>}
              </div>
            </div>
          );
        })}
      </div>

      {activeImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setActiveImage(null)}>
          <div className="max-w-5xl rounded-2xl bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-brand-accent">{activeImage.view}</p>
                <h4 className="text-lg font-semibold text-gray-900">{activeImage.label}</h4>
              </div>
              <button
                onClick={() => setActiveImage(null)}
                className="rounded-full border border-gray-200 px-3 py-1 text-sm font-semibold text-gray-700 hover:border-brand-primary"
              >
                Close
              </button>
            </div>
            <div className="mt-3 overflow-hidden rounded-xl border border-gray-200">
              <img src={activeImage.url} alt={activeImage.label} className="max-h-[70vh] w-full object-contain" />
            </div>
            <p className="mt-2 text-xs text-gray-600">Prompt: {activeImage.promptUsed}</p>
          </div>
        </div>
      )}
    </div>
  );
}
