"use client";

import { useMemo } from "react";
import { BrandCue, DesignRequest } from "@/types";
import { VIEW_DEFINITIONS } from "@/lib/views";
import { Check, Loader2 } from "lucide-react";
import clsx from "clsx";

interface PromptBuilderProps {
  form: DesignRequest;
  onChange: (update: Partial<DesignRequest>) => void;
  onGenerate: () => Promise<void>;
  loading: boolean;
}

const brandCueOptions: BrandCue[] = ["Tanishq", "CaratLane", "Titan", "Mia"];

export function PromptBuilder({ form, onChange, onGenerate, loading }: PromptBuilderProps) {
  const selectedViews = useMemo(
    () => VIEW_DEFINITIONS.filter((v) => v.includeByDefault || (form.lifestyleShot && v.key === "lifestyle")),
    [form.lifestyleShot],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-brand-accent">Prompt builder</p>
            <h2 className="text-xl font-semibold text-gray-900">Titan Jewelry Design Studio</h2>
            <p className="text-sm text-gray-600">Craft ecommerce-ready image prompts in one go.</p>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="text-sm font-medium text-gray-800">Creative direction</span>
            <textarea
              className="mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm shadow-inner focus:border-brand-primary focus:bg-white focus:outline-none"
              rows={3}
              value={form.prompt}
              placeholder="e.g., modern minimalist 18k rose gold diamond ring inspired by lotus motifs"
              onChange={(e) => onChange({ prompt: e.target.value })}
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
              label="Product type"
              value={form.productType}
              options={["ring", "necklace", "earrings", "bracelet", "watch accessory"]}
              onChange={(value) => onChange({ productType: value as DesignRequest["productType"] })}
            />
            <SelectField
              label="Metal"
              value={form.metal}
              options={["yellow gold", "rose gold", "white gold", "platinum", "silver"]}
              onChange={(value) => onChange({ metal: value as DesignRequest["metal"] })}
            />
            <SelectField
              label="Primary stone"
              value={form.stone}
              options={["diamond", "ruby", "emerald", "sapphire", "pearl", "none"]}
              onChange={(value) => onChange({ stone: value as DesignRequest["stone"] })}
            />
            <SelectField
              label="Style"
              value={form.style}
              options={["minimal", "traditional indian", "contemporary", "vintage", "avant-garde"]}
              onChange={(value) => onChange({ style: value as DesignRequest["style"] })}
            />
          </div>

          <div>
            <p className="text-sm font-medium text-gray-800">Brand cues</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {brandCueOptions.map((cue) => {
                const active = form.brandCues.includes(cue);
                return (
                  <button
                    key={cue}
                    type="button"
                    onClick={() =>
                      onChange({
                        brandCues: active
                          ? form.brandCues.filter((c) => c !== cue)
                          : [...form.brandCues, cue],
                      })
                    }
                    className={clsx(
                      "flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition",
                      active
                        ? "border-brand-primary bg-amber-50 text-brand-accent shadow-inner"
                        : "border-gray-200 bg-white text-gray-700 hover:border-brand-primary",
                    )}
                  >
                    {active && <Check size={14} />}
                    {cue}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-sm font-medium text-gray-800">
              <span>Ornamentation level</span>
              <span className="text-brand-accent">{form.ornamentationLevel}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={form.ornamentationLevel}
              onChange={(e) => onChange({ ornamentationLevel: Number(e.target.value) })}
              className="mt-2 w-full accent-brand-primary"
            />
            <p className="text-xs text-gray-600">Low for minimalism, high for ornate bridal looks.</p>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
            <div>
              <p className="text-sm font-medium text-gray-800">Lifestyle shot</p>
              <p className="text-xs text-gray-600">Add an optional on-hand or on-neck lifestyle image.</p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                type="checkbox"
                className="peer sr-only"
                checked={form.lifestyleShot}
                onChange={(e) => onChange({ lifestyleShot: e.target.checked })}
              />
              <div className="peer h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[4px] after:top-[4px] after:h-4 after:w-4 after:rounded-full after:bg-white after:transition-all peer-checked:bg-brand-primary peer-checked:after:translate-x-full peer-focus:outline-none" />
            </label>
          </div>

          <div className="rounded-xl border border-dashed border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
            <p className="font-medium text-gray-800">Views to generate</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-xs text-gray-600">
              {selectedViews.map((v) => (
                <li key={v.key}>
                  <span className="font-semibold text-gray-800">{v.label}</span> — {v.description}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={loading || !form.prompt}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-200 transition hover:bg-brand-accent disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Generating design set..." : "Generate design set"}
        </button>
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-800">{label}</span>
      <select
        className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm shadow-inner focus:border-brand-primary focus:outline-none"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
