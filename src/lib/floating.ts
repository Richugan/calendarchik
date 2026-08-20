/**
 * Floating wall-clock times.
 *
 * An event at 09:00 means 09:00 wherever the user happens to be. There is no
 * instant behind it and no offset to apply: create it in Los Angeles, open the
 * app in Paris, and it still reads 09:00.
 *
 * The awkward part is that a JS `Date` cannot express that — a Date is always
 * an instant. So a Date is only ever a *carrier* here, and which half of it
 * holds the wall clock depends on which side of the wire you are on:
 *
 *   - Storage (server): the **UTC** fields. Prisma writes a Date's UTC fields
 *     verbatim into a Postgres `timestamp(3)` and reads them back as UTC, so
 *     `getUTCHours()` is stable no matter what `TZ` the server runs under.
 *   - Rendering (client): the **local** fields. date-fns formats in local time,
 *     so a Date built with local 09:00 prints "09:00" in every zone.
 *
 * Mixing the two up is the one way to reintroduce an offset, so nothing outside
 * this module should build a Date out of an event time by hand. The canonical
 * form — what crosses the wire and what JSON carries — is the zone-less string
 * `YYYY-MM-DDTHH:mm:ss`.
 */

/** A wall clock with no zone attached, e.g. `2026-08-21T09:00:00`. */
export type FloatingDateTime = string;

const FLOATING_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

export function isFloatingDateTime(value: string): value is FloatingDateTime {
  return FLOATING_PATTERN.test(value);
}

function parts(value: FloatingDateTime) {
  const match = FLOATING_PATTERN.exec(value);
  if (!match) throw new RangeError(`Not a floating date-time: ${value}`);

  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6] ?? 0),
  };
}

function pad(value: number, length = 2) {
  return String(value).padStart(length, "0");
}

function join(p: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}): FloatingDateTime {
  return (
    `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}` +
    `T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`
  );
}

/** Server side: the Date Prisma should persist into a `timestamp(3)` column. */
export function floatingToStored(value: FloatingDateTime): Date {
  const p = parts(value);
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second));
}

/** Server side: the wall clock Prisma just handed back out of the database. */
export function storedToFloating(date: Date): FloatingDateTime {
  return join({
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  });
}

/** Client side: a Date that date-fns will render as this exact wall clock. */
export function floatingToLocal(value: FloatingDateTime): Date {
  const p = parts(value);
  return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
}

/** Client side: the wall clock a locally-built Date is standing in for. */
export function localToFloating(date: Date): FloatingDateTime {
  return join({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
  });
}

/** `20260821T090000` — the RFC 5545 spelling of the same wall clock. */
export function floatingToIcs(value: FloatingDateTime): string {
  const p = parts(value);
  return (
    `${pad(p.year, 4)}${pad(p.month)}${pad(p.day)}` +
    `T${pad(p.hour)}${pad(p.minute)}${pad(p.second)}`
  );
}
