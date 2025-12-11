"use client";

import { DesignSet } from "@/types";
import { Clock3, History } from "lucide-react";
import clsx from "clsx";

interface HistoryPanelProps {
  history: DesignSet[];
  activeId?: string;
  onSelect: (id: string) => void;
}

export function HistoryPanel({ history, activeId, onSelect }: HistoryPanelProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
        <History size={16} />
        Recent design sets
      </div>
      <div className="mt-3 space-y-2 max-h-[320px] overflow-y-auto pr-1 scrollbar-thin">
        {history.length === 0 && (
          <p className="text-xs text-gray-600">No design sets yet. Generate your first set to see history.</p>
        )}
        {history.map((set) => (
          <button
            key={set.id}
            onClick={() => onSelect(set.id)}
            className={clsx(
              "w-full rounded-lg border px-3 py-2 text-left text-sm transition",
              activeId === set.id
                ? "border-brand-primary bg-amber-50 text-brand-accent"
                : "border-gray-200 bg-white hover:border-brand-primary",
            )}
          >
            <div className="flex items-center justify-between text-xs text-gray-700">
              <span className="font-semibold capitalize text-gray-900">{set.productType}</span>
              <span className="flex items-center gap-1 text-[11px] text-gray-500">
                <Clock3 size={12} />
                {new Date(set.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs text-gray-600">{set.prompt}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
