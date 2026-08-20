"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, ChevronRightIcon, SettingsIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { CALENDAR_VIEWS, type CalendarView } from "@/lib/types";

type CalendarHeaderProps = {
  view: CalendarView;
  label: string;
  username: string;
  onViewChange: (view: CalendarView) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
};

export function CalendarHeader({
  view,
  label,
  username,
  onViewChange,
  onPrevious,
  onNext,
  onToday,
}: CalendarHeaderProps) {
  return (
    <header className="safe-top sticky top-0 z-30 border-b border-line bg-ink-1/92 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5 sm:py-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <span className="text-silver-sheen shrink-0 text-[17px] font-semibold tracking-tight">
            Calendarchik
          </span>

          <div className="hidden items-center gap-1.5 sm:flex">
            <Button size="sm" onClick={onToday}>
              Today
            </Button>
            <NavArrows onPrevious={onPrevious} onNext={onNext} />
          </div>

          <h1 className="truncate text-[15px] font-medium text-silver-100 sm:text-lg">{label}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <ViewSwitcher view={view} onViewChange={onViewChange} />
          </div>

          <Link
            href="/settings"
            aria-label={`Settings for ${username}`}
            title={`Signed in as ${username}`}
            className="grid size-9 place-items-center rounded-lg text-silver-400 transition hover:bg-ink-3 hover:text-silver-100"
          >
            <SettingsIcon className="size-[18px]" />
          </Link>
        </div>
      </div>

      {/* Mobile keeps navigation on its own row so the title never truncates. */}
      <div className="flex items-center justify-between gap-3 px-3 py-2.5 sm:hidden">
        <ViewSwitcher view={view} onViewChange={onViewChange} className="flex-1" />
        <div className="flex items-center gap-1">
          <Button size="sm" onClick={onToday}>
            Today
          </Button>
          <NavArrows onPrevious={onPrevious} onNext={onNext} />
        </div>
      </div>
    </header>
  );
}

function NavArrows({ onPrevious, onNext }: { onPrevious: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={onPrevious}
        aria-label="Previous"
        className="grid size-8 place-items-center rounded-lg text-silver-400 transition hover:bg-ink-3 hover:text-silver-100"
      >
        <ChevronLeftIcon className="size-[18px]" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next"
        className="grid size-8 place-items-center rounded-lg text-silver-400 transition hover:bg-ink-3 hover:text-silver-100"
      >
        <ChevronRightIcon className="size-[18px]" />
      </button>
    </div>
  );
}

function ViewSwitcher({
  view,
  onViewChange,
  className,
}: {
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Calendar view"
      className={cn(
        "flex items-center gap-0.5 rounded-xl border border-line bg-ink-2 p-0.5",
        className,
      )}
    >
      {CALENDAR_VIEWS.map((option) => {
        const active = option === view;
        return (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onViewChange(option)}
            className={cn(
              "flex-1 rounded-[10px] px-3 py-1.5 text-[13px] font-medium capitalize transition",
              active
                ? "bg-silver-200 text-ink-0 shadow-[0_1px_0_rgba(255,255,255,0.5)_inset]"
                : "text-silver-400 hover:text-silver-100",
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
