"use client";

import { addMinutes } from "date-fns";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CalendarHeader } from "@/components/calendar/CalendarHeader";
import { EventComposer } from "@/components/calendar/EventComposer";
import { EventDetails } from "@/components/calendar/EventDetails";
import { MonthView } from "@/components/calendar/MonthView";
import { SyncPrompt } from "@/components/calendar/SyncPrompt";
import { TimeGrid } from "@/components/calendar/TimeGrid";
import { PlusIcon } from "@/components/ui/icons";
import type { FeedUrls } from "@/lib/feed";
import { localToFloating } from "@/lib/floating";
import { hasLocalSubscription, markSubscribed, rememberSubscribed } from "@/lib/subscription";
import {
  formatRangeLabel,
  getViewDays,
  getViewRange,
  shiftAnchor,
  snapToSlot,
} from "@/lib/time";
import { isCalendarView, type CalendarEvent, type CalendarView } from "@/lib/types";
import { useSwipeNavigate } from "@/lib/useSwipeNavigate";

const VIEW_STORAGE_KEY = "calendarchik:view";

const noopSubscribe = () => () => {};

function readInitialView(): CalendarView {
  if (typeof window === "undefined") return "month";

  const stored = window.localStorage.getItem(VIEW_STORAGE_KEY);
  if (isCalendarView(stored)) return stored;

  return "month";
}

type CalendarShellProps = {
  username: string;
  feed: FeedUrls;
  initiallySubscribed: boolean;
};

export function CalendarShell({ username, feed, initiallySubscribed }: CalendarShellProps) {
  /**
   * Held back until the client takes over. Event times are floating now, so
   * they are no longer the reason; two client-only facts are:
   *
   *   - which day is "today", which comes from the visitor's own clock and
   *     zone, not the server's;
   *   - the starting view, which is read from localStorage if the visitor
   *     previously picked one.
   *
   * Rendering this on the server fails hydration on both counts — verified by
   * running the server at UTC+14 against a browser at UTC-7, where the week
   * grid disagreed on desktop and the view itself disagreed on a phone.
   */
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  const [view, setView] = useState<CalendarView>(readInitialView);
  const [anchor, setAnchor] = useState(() => new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loadedRangeKey, setLoadedRangeKey] = useState<string | null>(null);

  const [composerStart, setComposerStart] = useState<Date | null>(null);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [justCreated, setJustCreated] = useState<CalendarEvent | null>(null);
  const [subscribed, setSubscribed] = useState(initiallySubscribed);

  useEffect(() => {
    if (!mounted) return;

    if (initiallySubscribed) {
      rememberSubscribed();
      setSubscribed(true);
      return;
    }

    if (hasLocalSubscription()) {
      setSubscribed(true);
      void markSubscribed();
    }
  }, [mounted, initiallySubscribed]);

  const handleViewChange = useCallback((next: CalendarView) => {
    setView(next);
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
  }, []);

  const range = useMemo(() => getViewRange(view, anchor), [view, anchor]);
  const days = useMemo(() => getViewDays(view, anchor), [view, anchor]);

  const rangeKey = `${localToFloating(range.start)}|${localToFloating(range.end)}`;
  // Derived rather than stored, so navigating instantly reads as "loading"
  // without an extra state write.
  const loading = loadedRangeKey !== rangeKey;

  // Guards against an earlier, slower request overwriting a newer one.
  const requestId = useRef(0);

  useEffect(() => {
    if (!mounted) return;

    const id = ++requestId.current;
    const params = new URLSearchParams({
      start: localToFloating(range.start),
      end: localToFloating(range.end),
    });

    fetch(`/api/events?${params}`)
      .then((response) => (response.ok ? response.json() : { events: [] }))
      .then((payload) => {
        if (id !== requestId.current) return;
        setEvents(payload.events ?? []);
        setLoadedRangeKey(rangeKey);
      })
      .catch(() => {
        if (id !== requestId.current) return;
        setEvents([]);
        setLoadedRangeKey(rangeKey);
      });
  }, [mounted, rangeKey, range.start, range.end]);

  const goToday = useCallback(() => setAnchor(new Date()), []);
  const goPrevious = useCallback(
    () => setAnchor((current) => shiftAnchor(view, current, -1)),
    [view],
  );
  const goNext = useCallback(() => setAnchor((current) => shiftAnchor(view, current, 1)), [view]);
  const swipe = useSwipeNavigate(goPrevious, goNext);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;

      const shortcuts: Record<string, () => void> = {
        d: () => handleViewChange("day"),
        w: () => handleViewChange("week"),
        m: () => handleViewChange("month"),
        t: goToday,
        ArrowLeft: goPrevious,
        ArrowRight: goNext,
      };

      const action = shortcuts[event.key.toLowerCase()] ?? shortcuts[event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, goPrevious, goToday, handleViewChange]);

  /** Month cells have no time, so open the composer at a sensible default. */
  function openComposerForDay(day: Date) {
    const start = new Date(day);
    start.setHours(9, 0, 0, 0);
    setComposerStart(start);
  }

  function openComposerNow() {
    setComposerStart(snapToSlot(addMinutes(new Date(), 30)));
  }

  function handleCreated(event: CalendarEvent) {
    setEvents((current) => [...current, event]);
    setComposerStart(null);
    if (!subscribed) setJustCreated(event);
  }

  function handleMarkedSubscribed() {
    rememberSubscribed();
    setSubscribed(true);
  }

  function handleDeleted(id: string) {
    setEvents((current) => current.filter((event) => event.id !== id));
    setSelected(null);
  }

  if (!mounted) return <CalendarSkeleton />;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-ink-0">
      <CalendarHeader
        view={view}
        label={formatRangeLabel(view, anchor)}
        username={username}
        onViewChange={handleViewChange}
        onPrevious={goPrevious}
        onNext={goNext}
        onToday={goToday}
      />

      <main
        className="relative flex min-h-0 flex-1 flex-col touch-pan-y"
        {...swipe}
      >
        {loading ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 h-0.5 overflow-hidden">
            <div className="h-full w-1/3 animate-pulse bg-silver-300/70" />
          </div>
        ) : null}

        {view === "month" ? (
          <MonthView
            anchor={anchor}
            days={days}
            events={events}
            onCreate={openComposerForDay}
            onSelect={setSelected}
          />
        ) : (
          <TimeGrid
            days={days}
            events={events}
            onCreate={setComposerStart}
            onSelect={setSelected}
          />
        )}
      </main>

      <button
        type="button"
        onClick={openComposerNow}
        aria-label="New event"
        className="silver-sheen fixed right-4 z-30 flex size-14 items-center justify-center rounded-full text-ink-0 shadow-[0_10px_30px_-8px_rgba(255,255,255,0.45)] transition active:scale-95 sm:hidden"
        style={{ bottom: "max(1rem, calc(1rem + env(safe-area-inset-bottom)))" }}
      >
        <PlusIcon className="block size-6" strokeWidth={2.25} />
      </button>

      {/* Each dialog is keyed by what it is showing, so opening a different
          slot or event mounts a fresh, correctly-initialised form. */}
      {composerStart ? (
        <EventComposer
          key={composerStart.toISOString()}
          start={composerStart}
          onClose={() => setComposerStart(null)}
          onCreated={handleCreated}
        />
      ) : null}

      {justCreated ? (
        <SyncPrompt
          key={justCreated.id}
          event={justCreated}
          feed={feed}
          subscribed={subscribed}
          onClose={() => setJustCreated(null)}
          onSubscribed={handleMarkedSubscribed}
        />
      ) : null}

      {selected ? (
        <EventDetails
          key={selected.id}
          event={selected}
          onClose={() => setSelected(null)}
          onDeleted={handleDeleted}
        />
      ) : null}
    </div>
  );
}

function CalendarSkeleton() {
  return (
    <div className="flex h-dvh flex-col bg-ink-0">
      <div className="safe-top border-b border-line px-4 py-4">
        <div className="h-5 w-32 animate-pulse rounded bg-ink-3" />
      </div>
      <div className="flex-1 p-4">
        <div className="h-full w-full animate-pulse rounded-xl bg-ink-1" />
      </div>
    </div>
  );
}
