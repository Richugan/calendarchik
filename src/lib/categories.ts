export const CATEGORIES = ["WORK", "PHOTO"] as const;

export type Category = (typeof CATEGORIES)[number];

type CategoryStyle = {
  label: string;
  /** Solid vs outlined keeps the two readable without leaving the silver palette. */
  chip: string;
  block: string;
  dot: string;
  selected: string;
};

export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  WORK: {
    label: "Work",
    chip: "bg-silver-200 text-ink-0",
    block: "bg-silver-200 text-ink-0 border border-silver-50/40",
    dot: "bg-silver-200",
    selected: "silver-sheen text-ink-0 border-transparent",
  },
  PHOTO: {
    label: "Photo",
    chip: "bg-silver-200/12 text-silver-100 border border-silver-500",
    block: "bg-silver-200/12 text-silver-100 border border-silver-400",
    // Filled rather than outlined: at the 6px size used by the month view's
    // mobile dots, a ring is almost invisible against black.
    dot: "bg-silver-500",
    selected: "bg-silver-200/15 text-silver-50 border-silver-300",
  },
};

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

/**
 * What to show for an event: its own title, or the category label when the
 * user did not type one. Shared by the calendar views and the .ics SUMMARY so
 * the phone and the web app never disagree.
 */
export function eventLabel(event: { title: string; category: Category }) {
  return event.title || CATEGORY_STYLES[event.category].label;
}
