"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  /** Widen for the event composer, keep narrow for confirmations. */
  size?: "sm" | "md";
};

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", onKeyDown);

    // Prevent the calendar grid behind the sheet from scrolling on iOS.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the dialog so Escape and tabbing behave.
    panelRef.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-x-hidden sm:items-center"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/72 backdrop-blur-sm animate-fade-in"
      />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn(
          "relative w-full max-w-[100vw] min-w-0 animate-sheet-up outline-none",
          "max-h-[92dvh] overflow-x-hidden overflow-y-auto scrollbar-slim",
          "rounded-t-3xl sm:rounded-2xl",
          "border border-line bg-ink-2 shadow-[0_-8px_40px_rgba(0,0,0,0.7)] sm:shadow-[0_24px_60px_rgba(0,0,0,0.75)]",
          size === "sm" ? "sm:max-w-sm" : "sm:max-w-md",
        )}
      >
        {/* Grab handle reads as a bottom sheet on touch devices. */}
        <div className="flex justify-center pt-2.5 sm:hidden">
          <div className="h-1 w-9 rounded-full bg-silver-700" />
        </div>

        <div className="px-5 pt-4 pb-2 sm:pt-5">
          <h2 className="text-[17px] font-semibold tracking-tight text-silver-50">{title}</h2>
          {description ? (
            <p className="mt-1.5 text-[13px] leading-relaxed text-silver-400">{description}</p>
          ) : null}
        </div>

        {children ? <div className="px-5 pb-4">{children}</div> : null}

        {footer ? (
          <div className="safe-bottom sticky bottom-0 flex gap-2.5 border-t border-line bg-ink-2/95 px-5 pt-3 pb-4 backdrop-blur">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
