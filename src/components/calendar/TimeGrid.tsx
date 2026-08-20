"use client";

import { format, isToday, startOfDay } from "date-fns";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { CATEGORY_STYLES, eventLabel } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { floatingToLocal } from "@/lib/floating";
import {
  HOUR_HEIGHT_PX,
  MINUTE_HEIGHT_PX,
  layoutDayEvents,
  minutesSinceMidnight,
  snapToSlot,
} from "@/lib/time";
import type { CalendarEvent } from "@/lib/types";

const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const GUTTER_WIDTH = "3.25rem";
/** Where the grid is scrolled to on first paint, so the working day is visible.
 *  The small offset keeps the topmost hour label from being sliced in half. */
const INITIAL_SCROLL_HOUR = 7;
const INITIAL_SCROLL_OFFSET_PX = 12;

type TimeGridProps = {
  days: Date[];
  events: CalendarEvent[];
  onCreate: (start: Date) => void;
  onSelect: (event: CalendarEvent) => void;
};

export function TimeGrid({ days, events, onCreate, onSelect }: TimeGridProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: INITIAL_SCROLL_HOUR * HOUR_HEIGHT_PX - INITIAL_SCROLL_OFFSET_PX,
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  function handleColumnClick(day: Date, mouseEvent: MouseEvent<HTMLDivElement>) {
    const bounds = mouseEvent.currentTarget.getBoundingClientRect();
    const offsetY = mouseEvent.clientY - bounds.top;
    const minutes = Math.max(0, Math.min(offsetY / MINUTE_HEIGHT_PX, 24 * 60 - 30));

    const start = startOfDay(day);
    start.setMinutes(minutes);
    onCreate(snapToSlot(start));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 border-b border-line bg-ink-1">
        <div className="shrink-0" style={{ width: GUTTER_WIDTH }} />
        {days.map((day) => (
          <DayHeading key={day.toISOString()} day={day} compact={days.length > 1} />
        ))}
      </div>

      <div ref={scrollRef} className="scrollbar-slim overscroll-none-y min-h-0 flex-1 overflow-y-auto">
        <div className="relative flex" style={{ height: 24 * HOUR_HEIGHT_PX }}>
          <div className="relative shrink-0" style={{ width: GUTTER_WIDTH }}>
            {HOURS.slice(1).map((hour) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 text-[10px] font-medium tabular-nums text-silver-500"
                style={{ top: hour * HOUR_HEIGHT_PX }}
              >
                {String(hour).padStart(2, "0")}:00
              </span>
            ))}
          </div>

          {days.map((day) => (
            <div
              key={day.toISOString()}
              role="button"
              tabIndex={-1}
              aria-label={`Add an event on ${format(day, "d MMMM")}`}
              onClick={(mouseEvent) => handleColumnClick(day, mouseEvent)}
              className="relative min-w-0 flex-1 cursor-pointer border-l border-line"
            >
              {HOURS.map((hour) => (
                <div
                  key={hour}
                  className="pointer-events-none absolute inset-x-0 border-t border-line/70"
                  style={{ top: hour * HOUR_HEIGHT_PX }}
                />
              ))}

              {layoutDayEvents(events, day).map((positioned) => (
                <EventBlock
                  key={positioned.event.id}
                  positioned={positioned}
                  narrow={days.length > 1}
                  onSelect={onSelect}
                />
              ))}

              {isToday(day) ? <NowIndicator now={now} /> : null}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DayHeading({ day, compact }: { day: Date; compact: boolean }) {
  const today = isToday(day);

  return (
    <div className="min-w-0 flex-1 border-l border-line px-1 py-2 text-center">
      <div className="text-[10px] font-medium tracking-[0.08em] text-silver-500 uppercase">
        {compact ? (
          <>
            {/* Seven columns only fit one letter on a phone. */}
            <span className="sm:hidden">{format(day, "EEEEE")}</span>
            <span className="hidden sm:inline">{format(day, "EEE")}</span>
          </>
        ) : (
          format(day, "EEEE")
        )}
      </div>
      <div
        className={cn(
          "mx-auto mt-1 grid size-7 place-items-center rounded-full text-[13px] font-medium tabular-nums",
          today ? "bg-silver-100 font-semibold text-ink-0" : "text-silver-200",
        )}
      >
        {format(day, "d")}
      </div>
    </div>
  );
}

function EventBlock({
  positioned,
  narrow,
  onSelect,
}: {
  positioned: ReturnType<typeof layoutDayEvents>[number];
  narrow: boolean;
  onSelect: (event: CalendarEvent) => void;
}) {
  const { event, top, height, column, columnCount } = positioned;
  const style = CATEGORY_STYLES[event.category];
  const widthPercent = 100 / columnCount;

  const label = eventLabel(event);
  const startLabel = format(floatingToLocal(event.startsAt), "HH:mm");
  const endLabel = format(floatingToLocal(event.endsAt), "HH:mm");

  /**
   * A week column on a phone is ~55px, and splitting it between overlapping
   * events leaves too little room for text to wrap sensibly. Detail lines drop
   * out there, and once there is more than one column even the title goes,
   * leaving a colour-coded block the user can tap. Day view and every desktop
   * width keep the full content.
   */
  const hideOnPhone = narrow && "max-sm:hidden";

  return (
    <button
      type="button"
      title={`${label} · ${startLabel} – ${endLabel}`}
      onClick={(clickEvent) => {
        clickEvent.stopPropagation();
        onSelect(event);
      }}
      style={{
        top,
        height,
        left: `calc(${column * widthPercent}% + 2px)`,
        width: `calc(${widthPercent}% - 4px)`,
        zIndex: 10 + column,
      }}
      className={cn(
        "absolute flex flex-col items-start overflow-hidden rounded-md px-1.5 py-1 text-left transition hover:brightness-110",
        style.block,
      )}
    >
      <span
        className={cn(
          "w-full truncate text-[11px] leading-tight font-semibold",
          narrow && columnCount > 1 && "max-sm:hidden",
        )}
      >
        {label}
      </span>

      {height > 34 ? (
        <span
          className={cn(
            "w-full truncate text-[10px] leading-tight tabular-nums opacity-75",
            hideOnPhone,
          )}
        >
          {startLabel} – {endLabel}
        </span>
      ) : null}

      {height > 56 && event.notes ? (
        <span
          className={cn("mt-0.5 line-clamp-2 w-full text-[10px] leading-snug opacity-70", hideOnPhone)}
        >
          {event.notes}
        </span>
      ) : null}
    </button>
  );
}

function NowIndicator({ now }: { now: Date }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
      style={{ top: minutesSinceMidnight(now) * MINUTE_HEIGHT_PX }}
    >
      <span className="-ml-[4px] size-2 rounded-full bg-silver-50 shadow-[0_0_8px_rgba(255,255,255,0.8)]" />
      <span className="h-px flex-1 bg-silver-50/80" />
    </div>
  );
}
