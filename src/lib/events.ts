import { randomUUID } from "node:crypto";
import type { Event } from "@/generated/prisma/client";
import type { Category } from "@/lib/categories";
import { storedToFloating } from "@/lib/floating";
import type { CalendarEvent } from "@/lib/types";

/**
 * iCalendar UIDs must be globally unique and stable for the lifetime of the
 * event: if one changes, every subscriber gets a duplicate instead of an edit.
 */
export function generateEventUid() {
  return `${randomUUID()}@calendarchik`;
}

export function serializeEvent(event: Event): CalendarEvent {
  return {
    id: event.id,
    category: event.category as Category,
    title: event.title,
    startsAt: storedToFloating(event.startsAt),
    endsAt: storedToFloating(event.endsAt),
    notes: event.notes,
  };
}
