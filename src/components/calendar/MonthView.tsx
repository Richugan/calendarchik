"use client";

import { format, isSameMonth, isToday } from "date-fns";
import { CATEGORY_STYLES, eventLabel } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { floatingToLocal } from "@/lib/floating";
import { eventsForDay } from "@/lib/time";
import type { CalendarEvent } from "@/lib/types";

const MAX_CHIPS = 3;

type MonthViewProps = {
  anchor: Date;
  days: Date[];
  events: CalendarEvent[];
  onCreate: (day: Date) => void;
  onSelect: (event: CalendarEvent) => void;
};

export function MonthView({ anchor, days, events, onCreate, onSelect }: MonthViewProps) {
  const weekdayNames = days.slice(0, 7).map((day) => format(day, "EEE"));

  const weeks: Date[][] = [];
  for (let index = 0; index < days.length; index += 7) {
    weeks.push(days.slice(index, index + 7));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid shrink-0 grid-cols-7 border-b border-line bg-ink-1">
        {weekdayNames.map((name) => (
          <div
            key={name}
            className="px-1 py-2 text-center text-[10px] font-medium tracking-[0.08em] text-silver-500 uppercase sm:text-[11px]"
          >
            {name}
          </div>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7">
        {weeks.map((week) =>
          week.map((day) => (
            <MonthCell
              key={day.toISOString()}
              day={day}
              inMonth={isSameMonth(day, anchor)}
              events={eventsForDay(events, day)}
              onCreate={onCreate}
              onSelect={onSelect}
            />
          )),
        )}
      </div>
    </div>
  );
}

type MonthCellProps = {
  day: Date;
  inMonth: boolean;
  events: CalendarEvent[];
  onCreate: (day: Date) => void;
  onSelect: (event: CalendarEvent) => void;
};

function MonthCell({ day, inMonth, events, onCreate, onSelect }: MonthCellProps) {
  const today = isToday(day);
  const overflow = events.length - MAX_CHIPS;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Add an event on ${format(day, "d MMMM yyyy")}`}
      onClick={() => onCreate(day)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onCreate(day);
        }
      }}
      className={cn(
        "group relative flex min-h-[76px] cursor-pointer flex-col gap-1 border-r border-b border-line p-1 text-left transition sm:min-h-[104px] sm:p-1.5",
        "hover:bg-ink-2 focus-visible:bg-ink-2 focus-visible:outline-none",
        !inMonth && "bg-ink-1/40",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "grid size-6 place-items-center rounded-full text-[12px] font-medium tabular-nums sm:text-[13px]",
            today && "bg-silver-100 font-semibold text-ink-0",
            !today && inMonth && "text-silver-200",
            !today && !inMonth && "text-silver-600",
          )}
        >
          {format(day, "d")}
        </span>
      </div>

      {/* Narrow screens cannot fit readable chips, so they collapse to dots. */}
      <div className="flex flex-wrap items-center gap-1 px-0.5 sm:hidden">
        {events.slice(0, 4).map((event) => (
          <span
            key={event.id}
            className={cn("size-1.5 rounded-full", CATEGORY_STYLES[event.category].dot)}
          />
        ))}
        {events.length > 4 ? (
          <span className="text-[9px] leading-none text-silver-500">+{events.length - 4}</span>
        ) : null}
      </div>

      <div className="hidden min-h-0 flex-col gap-[3px] sm:flex">
        {events.slice(0, MAX_CHIPS).map((event) => (
          <button
            key={event.id}
            type="button"
            onClick={(clickEvent) => {
              clickEvent.stopPropagation();
              onSelect(event);
            }}
            className={cn(
              "flex w-full items-center gap-1.5 truncate rounded-[5px] px-1.5 py-[3px] text-left text-[11px] font-medium transition hover:brightness-110",
              CATEGORY_STYLES[event.category].chip,
            )}
          >
            <span className="tabular-nums opacity-80">
              {format(floatingToLocal(event.startsAt), "HH:mm")}
            </span>
            <span className="truncate">{eventLabel(event)}</span>
          </button>
        ))}

        {overflow > 0 ? (
          <span className="px-1.5 text-[10px] font-medium text-silver-500">+{overflow} more</span>
        ) : null}
      </div>
    </div>
  );
}
