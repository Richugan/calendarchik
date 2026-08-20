import type { Category } from "@/lib/categories";
import type { FloatingDateTime } from "@/lib/floating";

/** An event as it travels over the wire and lives in client state. */
export type CalendarEvent = {
  id: string;
  category: Category;
  /** Empty when the user did not name the event; see `eventLabel`. */
  title: string;
  /** Floating wall clock, e.g. `2026-08-21T09:00:00`. Never an instant. */
  startsAt: FloatingDateTime;
  endsAt: FloatingDateTime;
  notes: string;
};

export type CalendarView = "day" | "week" | "month";

export const CALENDAR_VIEWS: CalendarView[] = ["day", "week", "month"];

export function isCalendarView(value: unknown): value is CalendarView {
  return value === "day" || value === "week" || value === "month";
}
