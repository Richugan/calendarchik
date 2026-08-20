"use client";

import { format } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TrashIcon } from "@/components/ui/icons";
import { CATEGORY_STYLES, eventLabel } from "@/lib/categories";
import { floatingToLocal } from "@/lib/floating";
import type { CalendarEvent } from "@/lib/types";

type EventDetailsProps = {
  event: CalendarEvent;
  onClose: () => void;
  onDeleted: (id: string) => void;
};

export function EventDetails({ event, onClose, onDeleted }: EventDetailsProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const style = CATEGORY_STYLES[event.category];
  const start = floatingToLocal(event.startsAt);
  const end = floatingToLocal(event.endsAt);

  async function handleDelete() {
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/events/${event.id}`, { method: "DELETE" });
      if (!response.ok) {
        setError("Could not delete the event.");
        return;
      }
      onDeleted(event.id);
    } catch {
      setError("Could not reach the server.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={eventLabel(event)}
      // Once a title takes over the heading, the category still needs saying.
      description={event.title ? style.label : undefined}
      footer={
        <>
          <Button onClick={onClose} className="flex-1">
            Close
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={pending} className="flex-1">
            <TrashIcon className="size-4" />
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="rounded-xl border border-line bg-ink-1 p-3.5">
          <p className="text-[15px] font-medium text-silver-50">{format(start, "EEEE, d MMMM")}</p>
          <p className="mt-1 text-[13px] tabular-nums text-silver-400">
            {format(start, "HH:mm")} – {format(end, "HH:mm")}
          </p>
        </div>

        {event.notes ? (
          <div className="rounded-xl border border-line bg-ink-1 p-3.5">
            <span className="block text-[11px] font-medium tracking-[0.09em] text-silver-500 uppercase">
              Notes
            </span>
            <p className="mt-1.5 text-[14px] leading-relaxed whitespace-pre-wrap text-silver-200">
              {event.notes}
            </p>
          </div>
        ) : null}

        <p className="text-[12px] leading-relaxed text-silver-500">
          Deleting removes it from your iPhone on the next Calendar refresh.
          Pull down in the Calendar app if it is still sitting there.
        </p>

        {error ? (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
