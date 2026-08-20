"use client";

import { format } from "date-fns";
import { useState } from "react";
import { CopyField } from "@/components/CopyField";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PhoneIcon } from "@/components/ui/icons";
import { CATEGORY_STYLES, eventLabel } from "@/lib/categories";
import { floatingToLocal } from "@/lib/floating";
import type { FeedUrls } from "@/lib/feed";
import { markSubscribed } from "@/lib/subscription";
import type { CalendarEvent } from "@/lib/types";

type SyncPromptProps = {
  /** The parent keys this component by event id, so each new event starts the
   *  flow over from the first step without an effect to reset it. */
  event: CalendarEvent;
  feed: FeedUrls;
  subscribed: boolean;
  onClose: () => void;
  onSubscribed: () => void;
};

type Step = "ask" | "subscribe" | "synced";

export function SyncPrompt({ event, feed, subscribed, onClose, onSubscribed }: SyncPromptProps) {
  const [step, setStep] = useState<Step>("ask");

  const style = CATEGORY_STYLES[event.category];
  const start = floatingToLocal(event.startsAt);
  const end = floatingToLocal(event.endsAt);

  async function handleYes() {
    if (subscribed) {
      await markSubscribed();
      onSubscribed();
      onClose();
      return;
    }
    setStep("subscribe");
  }

  async function handleAlreadySubscribed() {
    await markSubscribed();
    onSubscribed();
    onClose();
  }

  async function handleSubscribe() {
    await markSubscribed();
    onSubscribed();
    // Hand off to Apple Calendar after the flag is saved, otherwise iOS
    // cancels the request and the next event asks again.
    window.location.href = feed.webcal;
    setStep("synced");
  }

  if (step === "ask") {
    return (
      <Modal
        open
        onClose={onClose}
        size="sm"
        title="Add to your iPhone calendar?"
        footer={
          <>
            <Button onClick={onClose} className="flex-1">
              Not now
            </Button>
            <Button variant="primary" onClick={handleYes} className="flex-[1.4]">
              Yes
            </Button>
          </>
        }
      >
        <div className="rounded-xl border border-line bg-ink-1 p-3.5">
          <div className="flex items-center gap-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${style.dot}`} />
            <span className="text-[15px] font-medium text-silver-50">{eventLabel(event)}</span>
          </div>
          <p className="mt-1.5 text-[13px] tabular-nums text-silver-400">
            {format(start, "EEEE, d MMMM")} · {format(start, "HH:mm")} – {format(end, "HH:mm")}
          </p>
          {event.notes ? (
            <p className="mt-2 border-t border-line pt-2 text-[13px] leading-relaxed text-silver-400">
              {event.notes}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={handleAlreadySubscribed}
          className="mt-3 w-full text-center text-[13px] text-silver-500 underline underline-offset-4 transition hover:text-silver-200"
        >
          I already subscribed
        </button>
      </Modal>
    );
  }

  if (step === "subscribe") {
    return (
      <Modal
        open
        onClose={onClose}
        title="Connect your iPhone once"
        description="Apple Calendar subscribes to your Calendarchik feed. After this one-time step, every event you create here shows up on your phone automatically."
        footer={
          <>
            <Button onClick={onClose} className="flex-1">
              Later
            </Button>
            <Button variant="primary" onClick={handleSubscribe} className="flex-[1.6]">
              <PhoneIcon className="size-4" />
              Subscribe
            </Button>
          </>
        }
      >
        <ol className="space-y-2.5 text-[13px] leading-relaxed text-silver-300">
          <Step index={1}>
            Tap <span className="font-medium text-silver-100">Subscribe</span> below. This must be
            done on the iPhone itself, in Safari.
          </Step>
          <Step index={2}>
            iOS opens a <span className="font-medium text-silver-100">Subscribe to Calendar</span>{" "}
            sheet. Confirm it.
          </Step>
          <Step index={3}>
            In Settings, set the feed&rsquo;s refresh to{" "}
            <span className="font-medium text-silver-100">Every 5 minutes</span> so new events
            arrive quickly.
          </Step>
        </ol>

        <div className="mt-4">
          <CopyField value={feed.webcal} label="Feed URL" />
          <p className="mt-2 text-[12px] leading-relaxed text-silver-500">
            On a computer? Copy this link and open it on your iPhone, or add it in Calendar via
            File → New Calendar Subscription.
          </p>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="It is on the way"
      description="The event is saved and already in your subscription feed."
      footer={
        <Button variant="primary" onClick={onClose} className="flex-1">
          Done
        </Button>
      }
    >
      <div className="space-y-3 rounded-xl border border-line bg-ink-1 p-3.5 text-[13px] leading-relaxed text-silver-400">
        <p>
          iPhone decides when to poll the feed, so the event appears within a few minutes rather
          than instantly.
        </p>
        <p>
          Want it right now? Open the{" "}
          <span className="font-medium text-silver-100">Calendar</span> app and pull down on the
          event list to force a refresh.
        </p>
      </div>
    </Modal>
  );
}

function Step({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full border border-line-strong text-[11px] font-medium text-silver-300">
        {index}
      </span>
      <span>{children}</span>
    </li>
  );
}
