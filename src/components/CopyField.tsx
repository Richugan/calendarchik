"use client";

import { useEffect, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

export function CopyField({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Clipboard is unavailable over plain http on some browsers; the input
      // below is selectable so the user can still copy by hand.
    }
  }

  return (
    <div className="space-y-1.5">
      {label ? (
        <span className="block text-[11px] font-medium tracking-[0.09em] text-silver-500 uppercase">
          {label}
        </span>
      ) : null}
      <div className="flex items-stretch gap-2">
        <input
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="min-w-0 flex-1 rounded-xl border border-line-strong bg-ink-1 px-3 py-2.5 font-mono text-[12px] text-silver-300 outline-none focus:border-silver-500"
        />
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy to clipboard"
          className={cn(
            "grid w-11 shrink-0 place-items-center rounded-xl border transition",
            copied
              ? "border-silver-300 bg-silver-200 text-ink-0"
              : "border-line-strong bg-ink-3 text-silver-300 hover:border-silver-600 hover:text-silver-50",
          )}
        >
          {copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
        </button>
      </div>
    </div>
  );
}
