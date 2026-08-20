/**
 * Shared control styling. The 16px font size is deliberate: iOS Safari zooms
 * the viewport when a focused input is smaller than that.
 */
export const inputClassName =
  "w-full rounded-xl border border-line-strong bg-ink-1 px-3.5 text-[16px] text-silver-50 " +
  "placeholder:text-silver-600 transition outline-none " +
  "focus:border-silver-400 focus:ring-2 focus:ring-silver-300/20";

export const controlHeightClassName = "h-11";

/** Date/time inputs: iOS will otherwise refuse to shrink below their glyph width. */
export const dateTimeInputClassName = "min-w-0 max-w-full";

export const labelClassName =
  "block text-[11px] font-medium uppercase tracking-[0.09em] text-silver-500";
