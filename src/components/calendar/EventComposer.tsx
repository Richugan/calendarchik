"use client";

import { addMinutes, differenceInMinutes, format } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  controlHeightClassName,
  dateTimeInputClassName,
  inputClassName,
  labelClassName,
} from "@/components/ui/input";
import { CATEGORIES, CATEGORY_STYLES, type Category } from "@/lib/categories";
import { cn } from "@/lib/cn";
import { localToFloating } from "@/lib/floating";
import {
  combineDateAndTime,
  fromDateInputValue,
  toDateInputValue,
  toTimeInputValue,
} from "@/lib/time";
import type { CalendarEvent } from "@/lib/types";
import { TITLE_MAX_LENGTH } from "@/lib/validation";

type TimePreset = { label: string; start: string; end: string };

const TIME_PRESETS: TimePreset[] = [
  { label: "6am – 12pm", start: "06:00", end: "12:00" },
  { label: "12pm – 8pm", start: "12:00", end: "20:00" },
];

const DEFAULT_START_TIME = TIME_PRESETS[0].start;
const DEFAULT_END_TIME = TIME_PRESETS[0].end;

type EventComposerProps = {
  /**
   * Day the user clicked. Times default to the first preset (6am–12pm); the
   * parent keys this component by the slot so a new day remounts a fresh form.
   */
  start: Date;
  onClose: () => void;
  onCreated: (event: CalendarEvent) => void;
};

export function EventComposer({ start, onClose, onCreated }: EventComposerProps) {
  const [category, setCategory] = useState<Category>("WORK");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => toDateInputValue(start));
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [endTime, setEndTime] = useState(DEFAULT_END_TIME);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  /** Dragging the start time carries the end time along, preserving duration. */
  function handleStartTimeChange(value: string) {
    if (!date) {
      setStartTime(value);
      return;
    }

    const previousStart = combineDateAndTime(fromDateInputValue(date), startTime || value);
    const previousEnd = combineDateAndTime(fromDateInputValue(date), endTime || value);
    const duration = Math.max(differenceInMinutes(previousEnd, previousStart), 15);

    setStartTime(value);
    setEndTime(toTimeInputValue(addMinutes(combineDateAndTime(fromDateInputValue(date), value), duration)));
  }

  async function handleSubmit() {
    setPending(true);
    setError(null);

    const day = fromDateInputValue(date);
    const startsAt = combineDateAndTime(day, startTime);
    let endsAt = combineDateAndTime(day, endTime);

    // A 23:00 → 00:30 event is the one legitimate way end lands before start.
    if (endsAt <= startsAt) endsAt = addMinutes(endsAt, 24 * 60);

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title: title.trim(),
          // Wall clocks, not instants: the server stores exactly these digits.
          startsAt: localToFloating(startsAt),
          endsAt: localToFloating(endsAt),
          notes: notes.trim(),
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(payload.error ?? "Could not save the event.");
        return;
      }

      onCreated(payload.event as CalendarEvent);
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="New event"
      description={format(start, "EEEE, d MMMM")}
      footer={
        <>
          <Button onClick={onClose} className="flex-1" disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSubmit} className="flex-[1.4]" disabled={pending}>
            {pending ? "Adding…" : "Add"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="event-title" className={labelClassName}>
            Title <span className="font-normal text-silver-600">optional</span>
          </label>
          {/* Placeholder is the category, so leaving this empty visibly means
              "just call it Work" and the two-click flow still works. */}
          <input
            id="event-title"
            type="text"
            value={title}
            maxLength={TITLE_MAX_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={CATEGORY_STYLES[category].label}
            className={cn(inputClassName, controlHeightClassName)}
          />
        </div>

        <div className="space-y-2">
          <span className={labelClassName}>Type</span>
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((option) => {
              const active = option === category;
              const style = CATEGORY_STYLES[option];
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(option)}
                  className={cn(
                    "h-12 rounded-xl border text-[15px] font-medium transition",
                    active
                      ? style.selected
                      : "border-line-strong bg-ink-1 text-silver-400 hover:border-silver-600 hover:text-silver-100",
                  )}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 space-y-2">
          <span className={labelClassName}>When</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={cn(inputClassName, controlHeightClassName, dateTimeInputClassName)}
          />
          <div className="grid min-w-0 grid-cols-2 gap-2">
            <div className="min-w-0">
              <label className={cn(labelClassName, "mb-1.5 normal-case tracking-normal")} htmlFor="start-time">
                Start
              </label>
              <input
                id="start-time"
                type="time"
                step={300}
                value={startTime}
                onChange={(event) => handleStartTimeChange(event.target.value)}
                className={cn(inputClassName, controlHeightClassName, dateTimeInputClassName, "tabular-nums")}
              />
            </div>
            <div className="min-w-0">
              <label className={cn(labelClassName, "mb-1.5 normal-case tracking-normal")} htmlFor="end-time">
                End
              </label>
              <input
                id="end-time"
                type="time"
                step={300}
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                className={cn(inputClassName, controlHeightClassName, dateTimeInputClassName, "tabular-nums")}
              />
            </div>
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-2">
            {TIME_PRESETS.map((preset) => {
              const active =
                startTime.slice(0, 5) === preset.start && endTime.slice(0, 5) === preset.end;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setStartTime(preset.start);
                    setEndTime(preset.end);
                  }}
                  className={cn(
                    "h-10 rounded-xl border text-[13px] font-medium tabular-nums transition",
                    active
                      ? "border-silver-400 bg-silver-200 text-ink-0"
                      : "border-line-strong bg-ink-1 text-silver-300 hover:border-silver-600 hover:text-silver-100",
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="notes" className={labelClassName}>
            Notes
          </label>
          <textarea
            id="notes"
            rows={3}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Anything you want to remember"
            className={cn(inputClassName, "resize-none py-2.5 leading-relaxed")}
          />
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-[13px] text-danger"
          >
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
