/**
 * Minimal RFC 5545 serializer for the read-only subscription feed.
 *
 * Only the subset Apple Calendar needs for a published feed is implemented:
 * VCALENDAR + VEVENT. DTSTART/DTEND are emitted as *floating* local times —
 * no trailing "Z" and no TZID — which RFC 5545 section 3.3.5 defines as "the
 * same hour, minute and second value regardless of which time zone is
 * currently being observed". That is exactly the semantic we want, it needs no
 * VTIMEZONE block, and Apple Calendar renders it correctly on iOS.
 *
 * DTSTAMP, CREATED and LAST-MODIFIED stay UTC instants with the "Z": they are
 * protocol metadata about the record, not times the user chose.
 */

import { floatingToIcs, type FloatingDateTime } from "@/lib/floating";

export type IcsEvent = {
  uid: string;
  summary: string;
  description?: string;
  /** Floating wall clock; see src/lib/floating.ts. */
  startsAt: FloatingDateTime;
  endsAt: FloatingDateTime;
  sequence?: number;
  status?: "CONFIRMED" | "CANCELLED";
  createdAt?: Date;
  updatedAt?: Date;
};

export type IcsCalendar = {
  name: string;
  description?: string;
  /** How often subscribers should re-poll, as an ISO 8601 duration. */
  refreshInterval?: string;
  events: IcsEvent[];
};

const CRLF = "\r\n";

function pad(value: number, length = 2) {
  return String(value).padStart(length, "0");
}

/** `20260820T170000Z` — for protocol stamps only, never for DTSTART/DTEND. */
export function formatUtcTimestamp(date: Date) {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

/** Escapes a TEXT value per RFC 5545 section 3.3.11. */
function escapeText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Content lines are limited to 75 octets, with continuations prefixed by a
 * space. The limit is in bytes rather than characters, so multi-byte sequences
 * (an emoji or a Cyrillic note) must not be split down the middle.
 */
function foldLine(line: string) {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;

  const chunks: string[] = [];
  let start = 0;
  let limit = 75;

  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Walk back off any UTF-8 continuation byte (0b10xxxxxx).
    while (end > start && end < bytes.length && (bytes[end] & 0xc0) === 0x80) {
      end -= 1;
    }
    chunks.push(bytes.subarray(start, end).toString("utf8"));
    start = end;
    limit = 74; // the leading space of a continuation line counts toward the 75
  }

  return chunks.join(`${CRLF} `);
}

function line(name: string, value: string) {
  return foldLine(`${name}:${value}`);
}

export function buildCalendar(calendar: IcsCalendar): string {
  const stamp = formatUtcTimestamp(new Date());
  const refresh = calendar.refreshInterval ?? "PT15M";

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    line("VERSION", "2.0"),
    line("PRODID", "-//Calendarchik//Calendar Feed//EN"),
    line("CALSCALE", "GREGORIAN"),
    line("METHOD", "PUBLISH"),
    line("X-WR-CALNAME", escapeText(calendar.name)),
    // Both spellings exist in the wild; Apple honours them as refresh hints.
    line("X-PUBLISHED-TTL", refresh),
    `REFRESH-INTERVAL;VALUE=DURATION:${refresh}`,
  ];

  if (calendar.description) {
    lines.push(line("X-WR-CALDESC", escapeText(calendar.description)));
  }

  // Deliberately no X-WR-TIMEZONE. That property exists to tell a consumer
  // which named zone to resolve floating times in, which is precisely the
  // reinterpretation this calendar must avoid.

  for (const event of calendar.events) {
    lines.push("BEGIN:VEVENT");
    lines.push(line("UID", event.uid));
    lines.push(line("DTSTAMP", stamp));
    lines.push(line("DTSTART", floatingToIcs(event.startsAt)));
    lines.push(line("DTEND", floatingToIcs(event.endsAt)));
    lines.push(line("SUMMARY", escapeText(event.summary)));

    if (event.description) {
      lines.push(line("DESCRIPTION", escapeText(event.description)));
    }
    if (event.createdAt) {
      lines.push(line("CREATED", formatUtcTimestamp(event.createdAt)));
    }
    if (event.updatedAt) {
      lines.push(line("LAST-MODIFIED", formatUtcTimestamp(event.updatedAt)));
    }

    lines.push(line("SEQUENCE", String(event.sequence ?? 0)));
    if (event.status === "CANCELLED") {
      lines.push(line("STATUS", "CANCELLED"));
      lines.push(line("TRANSP", "TRANSPARENT"));
    } else {
      lines.push(line("TRANSP", "OPAQUE"));
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");

  return `${lines.join(CRLF)}${CRLF}`;
}
