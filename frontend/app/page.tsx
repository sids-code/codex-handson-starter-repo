"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { PromptBuilder } from "./components/PromptBuilder";
import { ImageGrid } from "./components/ImageGrid";
import { HistoryPanel } from "./components/HistoryPanel";
import { BrandCue, DesignRequest, DesignSet, ViewKey } from "@/types";

const defaultForm: DesignRequest = {
  prompt: "modern minimalist 18k rose gold diamond ring inspired by lotus motifs",
  productType: "ring",
  metal: "rose gold",
  stone: "diamond",
  style: "minimal",
  brandCues: ["Titan"],
  ornamentationLevel: 5,
  lifestyleShot: false,
};

export default function HomePage() {
  const [form, setForm] = useState<DesignRequest>(defaultForm);
  const [currentSet, setCurrentSet] = useState<DesignSet | null>(null);
  const [history, setHistory] = useState<DesignSet[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [regeneratingView, setRegeneratingView] = useState<ViewKey | null>(null);

  const selectedBrands = useMemo(() => currentSet?.brandCues.join(", ") || "None", [currentSet]);

  const fetchHistory = useCallback(async () => {
    const res = await fetch("/api/designs", { cache: "no-store" });
    if (res.ok) {
      const data: DesignSet[] = await res.json();
      setHistory(data);
      if (!currentSet && data.length > 0) {
        setCurrentSet(data[0]);
      }
    }
  }, [currentSet]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    setStatus("Generating Titan-grade visuals...");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error?.message || body.error || "Failed to generate images");
      }
      const data: DesignSet = await res.json();
      setCurrentSet(data);
      setHistory((prev) => {
        const without = prev.filter((d) => d.id !== data.id);
        return [data, ...without];
      });
      setStatus("Design set ready.");
    } catch (err: any) {
      setError(err.message || "Unable to generate images");
    } finally {
      setLoading(false);
      setTimeout(() => setStatus(null), 1500);
    }
  };

  const handleSelectHistory = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/designs/${id}`);
      if (!res.ok) throw new Error("Unable to load design set");
      const data: DesignSet = await res.json();
      setCurrentSet(data);
      setForm({
        prompt: data.prompt,
        productType: data.productType,
        metal: data.metal,
        stone: data.stone,
        style: data.style,
        brandCues: data.brandCues as BrandCue[],
        ornamentationLevel: data.ornamentationLevel,
        lifestyleShot: data.lifestyleShot,
      });
      setStatus("Restored previous design set");
    } catch (err: any) {
      setError(err.message || "Unable to load design set");
    } finally {
      setLoading(false);
      setTimeout(() => setStatus(null), 1200);
    }
  };

  const handleRegenerate = async (view: ViewKey) => {
    if (!currentSet) return;
    setRegeneratingView(view);
    setError(null);
    setStatus(`Regenerating ${view} view...`);
    try {
      const res = await fetch(`/api/designs/${currentSet.id}/regenerate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ view }),
      });
      if (!res.ok) throw new Error("Unable to regenerate view");
      const data: DesignSet = await res.json();
      setCurrentSet(data);
      setHistory((prev) => {
        const without = prev.filter((d) => d.id !== data.id);
        return [data, ...without];
      });
      setStatus("View regenerated.");
    } catch (err: any) {
      setError(err.message || "Unable to regenerate view");
    } finally {
      setRegeneratingView(null);
      setTimeout(() => setStatus(null), 1200);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-brand-accent">Titan Jewelry Design Studio</p>
          <h1 className="text-2xl font-bold text-gray-900">Generate ecommerce-ready design imagery</h1>
          <p className="text-sm text-gray-600">Prompts are translated into studio-grade shots with metadata saved for quick recall.</p>
        </div>
        {status && (
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow">
            <Sparkles size={16} className="text-brand-primary" />
            {status}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <PromptBuilder
            form={form}
            onChange={(update) => setForm((prev) => ({ ...prev, ...update }))}
            onGenerate={handleGenerate}
            loading={loading}
          />
          <HistoryPanel history={history} activeId={currentSet?.id} onSelect={handleSelectHistory} />
        </div>

        <div className="lg:col-span-2 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              <AlertCircle size={16} /> {error}
            </div>
          )}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-brand-accent">Design brief</p>
                <h3 className="text-lg font-semibold text-gray-900">Current metadata</h3>
              </div>
              {loading && (
                <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-brand-accent">
                  <Loader2 className="h-4 w-4 animate-spin" /> Working
                </span>
              )}
            </div>
            {currentSet ? (
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-gray-700 sm:grid-cols-3">
                <InfoItem label="Product" value={currentSet.productType} />
                <InfoItem label="Metal" value={currentSet.metal} />
                <InfoItem label="Stone" value={currentSet.stone} />
                <InfoItem label="Style" value={currentSet.style} />
                <InfoItem label="Ornamentation" value={`${currentSet.ornamentationLevel}/10`} />
                <InfoItem label="Lifestyle shot" value={currentSet.lifestyleShot ? "Yes" : "No"} />
                <InfoItem label="Brand cues" value={selectedBrands} fullWidth />
                <div className="col-span-2 sm:col-span-3 rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
                  <p className="text-xs uppercase tracking-[0.15em] text-gray-500">Prompt</p>
                  <p className="mt-1 text-gray-900">{currentSet.prompt}</p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-gray-600">Submit a prompt to see design metadata.</p>
            )}
          </div>
          <ImageGrid design={currentSet} onRegenerate={handleRegenerate} regeneratingView={regeneratingView} />
        </div>
      </div>
    </main>
  );
}

function InfoItem({ label, value, fullWidth = false }: { label: string; value: string; fullWidth?: boolean }) {
  return (
    <div className={`rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 ${fullWidth ? "col-span-2 sm:col-span-3" : ""}`}>
      <p className="text-[11px] uppercase tracking-[0.15em] text-gray-500">{label}</p>
      <p className="text-sm font-semibold text-gray-900">{value}</p>
    </div>
  );
}
