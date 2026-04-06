"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

type CodeRevealProps = {
  code: string;
  claimedAt?: string;
};

export function CodeReveal({ code, claimedAt }: CodeRevealProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border border-[#d8d5d2] bg-[#f6f5f3] p-4">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-[#77706b]">Your Breville code</p>
        <p className="mt-1 break-all font-mono text-[1.5rem] font-semibold tracking-[0.14em] text-[#252a33]">{code}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[#6c6560]">
          {claimedAt
            ? `Issued ${new Date(claimedAt).toLocaleString()}`
            : "Saved to your account for future checkout."}
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2 rounded-full border border-[#2a2f3a] px-4 py-2 text-sm font-medium text-[#1f2430] transition hover:bg-[#e8e7e5]"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied" : "Copy code"}
        </button>
      </div>
    </div>
  );
}
