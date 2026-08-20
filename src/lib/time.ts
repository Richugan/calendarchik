import {
  addDays,
  addMonths,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isSameYear,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import { floatingToLocal } from "@/lib/floating";
import type { CalendarEvent, CalendarView } from "@/lib/types";

/** 0 = Sunday, 1 = Monday. Change this one constant to flip the week start. */
export const WEEK_STARTS_ON = 1 as const;

export const SLOT_MINUTES = 30;
export const HOUR_HEIGHT_PX = 56;
export const MINUTE_HEIGHT_PX = HOUR_HEIGHT_PX / 60;

export function startOfWeekLocal(date: Date) {
  return startOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
}

export function endOfWeekLocal(date: Date) {
  return endOfWeek(date, { weekStartsOn: WEEK_STARTS_ON });
}

/**
 * The visible date span for a view. The month view is padded out to whole
 * weeks because the grid always renders leading/trailing days.
 */
export function getViewRange(view: CalendarView, anchor: Date): { start: Date; end: Date } {
  if (view === "day") {
    return { start: startOfDay(anchor), end: endOfDay(anchor) };
  }
  if (view === "week") {
    return { start: startOfWeekLocal(anchor), end: endOfWeekLocal(anchor) };
  }
  return {
    start: startOfWeekLocal(startOfMonth(anchor)),
    end: endOfWeekLocal(endOfMonth(anchor)),
  };
}

export function shiftAnchor(view: CalendarView, anchor: Date, direction: 1 | -1): Date {
  if (view === "day") return addDays(anchor, direction);
  if (view === "week") return addDays(anchor, 7 * direction);
  return addMonths(anchor, direction);
}

export function getViewDays(view: CalendarView, anchor: Date): Date[] {
  const { start, end } = getViewRange(view, anchor);
  const days: Date[] = [];
  let cursor = startOfDay(start);
  while (cursor <= end) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function formatRangeLabel(view: CalendarView, anchor: Date): string {
  if (view === "day") return format(anchor, "d MMMM yyyy");
  if (view === "month") return format(anchor, "MMMM yyyy");

  const start = startOfWeekLocal(anchor);
  const end = endOfWeekLocal(anchor);

  if (isSameMonth(start, end)) return format(start, "MMMM yyyy");
  if (isSameYear(start, end)) return `${format(start, "MMM")} – ${format(end, "MMM yyyy")}`;
  return `${format(start, "MMM yyyy")} – ${format(end, "MMM yyyy")}`;
}

export function minutesSinceMidnight(date: Date) {
  return date.getHours() * 60 + date.getMinutes();
}

/** Rounds a click position on the time grid down to the nearest half hour. */
export function snapToSlot(date: Date) {
  const snapped = new Date(date);
  snapped.setMinutes(Math.floor(snapped.getMinutes() / SLOT_MINUTES) * SLOT_MINUTES, 0, 0);
  return snapped;
}

export function combineDateAndTime(day: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const result = new Date(day);
  result.setHours(hours ?? 0, minutes ?? 0, 0, 0);
  return result;
}

export function toTimeInputValue(date: Date) {
  return format(date, "HH:mm");
}

export function toDateInputValue(date: Date) {
  return format(date, "yyyy-MM-dd");
}

/** Parses a `yyyy-MM-dd` value as a *local* date, which `new Date()` will not do. */
export function fromDateInputValue(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function eventsForDay(events: CalendarEvent[], day: Date): CalendarEvent[] {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = endOfDay(day).getTime();

  return events
    .filter((event) => {
      const start = floatingToLocal(event.startsAt).getTime();
      const end = floatingToLocal(event.endsAt).getTime();
      return start <= dayEnd && end >= dayStart;
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export type PositionedEvent = {
  event: CalendarEvent;
  top: number;
  height: number;
  /** Zero-based column within its overlap cluster. */
  column: number;
  /** Total columns in that cluster, so widths add up to 100%. */
  columnCount: number;
};

/**
 * Assigns side-by-side columns to overlapping events, the way Google Calendar
 * does: events are grouped into clusters of mutual overlap, and within a
 * cluster each event takes the first column that has already ended.
 */
export function layoutDayEvents(events: CalendarEvent[], day: Date): PositionedEvent[] {
  const dayStart = startOfDay(day).getTime();
  const dayEnd = endOfDay(day).getTime();

  const items = eventsForDay(events, day).map((event) => {
    const rawStart = floatingToLocal(event.startsAt).getTime();
    const rawEnd = floatingToLocal(event.endsAt).getTime();
    // Clamp so an event spanning midnight still renders inside this column.
    const start = Math.max(rawStart, dayStart);
    const end = Math.min(Math.max(rawEnd, start + 15 * 60_000), dayEnd);
    return { event, start, end };
  });

  const positioned: PositionedEvent[] = [];
  let cluster: PositionedEvent[] = [];
  let columnEnds: number[] = [];
  let clusterEnd = -Infinity;

  const flushCluster = () => {
    const columnCount = columnEnds.length || 1;
    for (const item of cluster) item.columnCount = columnCount;
    cluster = [];
    columnEnds = [];
    clusterEnd = -Infinity;
  };

  for (const item of items) {
    if (item.start >= clusterEnd && cluster.length > 0) flushCluster();

    let column = columnEnds.findIndex((end) => end <= item.start);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(item.end);
    } else {
      columnEnds[column] = item.end;
    }

    const startMinutes = (item.start - dayStart) / 60_000;
    const endMinutes = (item.end - dayStart) / 60_000;

    const entry: PositionedEvent = {
      event: item.event,
      top: startMinutes * MINUTE_HEIGHT_PX,
      height: Math.max((endMinutes - startMinutes) * MINUTE_HEIGHT_PX, 18),
      column,
      columnCount: 1,
    };

    positioned.push(entry);
    cluster.push(entry);
    clusterEnd = Math.max(clusterEnd, item.end);
  }

  if (cluster.length > 0) flushCluster();

  return positioned;
}
