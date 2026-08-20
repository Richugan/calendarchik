"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyField } from "@/components/CopyField";
import { Button } from "@/components/ui/Button";
import { ChevronLeftIcon, PhoneIcon } from "@/components/ui/icons";
import type { FeedUrls } from "@/lib/feed";
import { markSubscribed } from "@/lib/subscription";

type SettingsScreenProps = {
  username: string;
  feed: FeedUrls;
  subscribed: boolean;
};

export function SettingsScreen({ username, feed, subscribed }: SettingsScreenProps) {
  const router = useRouter();
  const [urls, setUrls] = useState(feed);
  const [isSubscribed, setIsSubscribed] = useState(subscribed);
  const [rotating, setRotating] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  async function handleSubscribe() {
    await markSubscribed();
    setIsSubscribed(true);
    window.location.href = urls.webcal;
  }

  async function handleRotate() {
    const confirmed = window.confirm(
      "Generate a new feed link? Your iPhone will stop receiving updates until you subscribe again.",
    );
    if (!confirmed) return;

    setRotating(true);
    try {
      const response = await fetch("/api/me/subscription", { method: "PUT" });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.feed) {
        setUrls(payload.feed as FeedUrls);
        setIsSubscribed(false);
      }
    } finally {
      setRotating(false);
    }
  }

  return (
    <div className="min-h-dvh bg-ink-0">
      <header className="safe-top sticky top-0 z-20 border-b border-line bg-ink-1/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3.5">
          <Link
            href="/"
            aria-label="Back to calendar"
            className="grid size-9 place-items-center rounded-lg text-silver-400 transition hover:bg-ink-3 hover:text-silver-100"
          >
            <ChevronLeftIcon className="size-[18px]" />
          </Link>
          <h1 className="text-[17px] font-semibold tracking-tight text-silver-50">Settings</h1>
        </div>
      </header>

      <main className="safe-bottom mx-auto max-w-2xl space-y-4 px-4 py-6">
        <Section title="iPhone sync">
          <div className="flex items-start gap-3 rounded-xl border border-line bg-ink-1 p-3.5">
            <span
              className={`mt-1 size-2 shrink-0 rounded-full ${
                isSubscribed ? "bg-silver-100" : "bg-silver-600"
              }`}
            />
            <div className="min-w-0">
              <p className="text-[14px] font-medium text-silver-50">
                {isSubscribed ? "Subscription set up" : "Not connected yet"}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-silver-400">
                {isSubscribed
                  ? "Your iPhone polls this feed on its own schedule. Open the Calendar app and pull down to refresh immediately."
                  : "Subscribe once and every event you create here appears in Apple Calendar automatically."}
              </p>
            </div>
          </div>

          <Button variant="primary" size="lg" onClick={handleSubscribe} className="w-full">
            <PhoneIcon className="size-4" />
            {isSubscribed ? "Re-open subscription link" : "Subscribe on this iPhone"}
          </Button>

          <CopyField value={urls.webcal} label="webcal link" />
          <CopyField value={urls.https} label="https link (for apps that reject webcal)" />

          <div className="rounded-xl border border-line bg-ink-1 p-3.5">
            <p className="text-[13px] font-medium text-silver-100">Make updates arrive faster</p>
            <ol className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-silver-400">
              <li>
                1. Open <span className="text-silver-200">Settings</span> →{" "}
                <span className="text-silver-200">Apps</span> →{" "}
                <span className="text-silver-200">Calendar</span> →{" "}
                <span className="text-silver-200">Accounts</span>.
              </li>
              <li>
                2. Pick <span className="text-silver-200">Calendarchik</span>, then set{" "}
                <span className="text-silver-200">Refresh</span> to{" "}
                <span className="text-silver-200">Every 5 minutes</span>.
              </li>
              <li>
                3. Under <span className="text-silver-200">Fetch New Data</span>, make sure Fetch is
                enabled for the subscribed calendar.
              </li>
            </ol>
            <p className="mt-2.5 text-[12px] leading-relaxed text-silver-500">
              iOS treats the interval as a target, not a promise, and defers polling in Low Power
              Mode. A pull-to-refresh in the Calendar app always forces a fetch.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRotate}
            disabled={rotating}
            className="text-[13px] text-silver-500 underline underline-offset-4 transition hover:text-silver-200 disabled:opacity-50"
          >
            {rotating ? "Generating…" : "Generate a new feed link"}
          </button>
        </Section>

        <Section title="Account">
          <div className="flex items-center justify-between rounded-xl border border-line bg-ink-1 p-3.5">
            <div>
              <p className="text-[11px] font-medium tracking-[0.09em] text-silver-500 uppercase">
                Signed in as
              </p>
              <p className="mt-0.5 text-[15px] font-medium text-silver-50">{username}</p>
            </div>
            <Button onClick={handleLogout}>Sign out</Button>
          </div>
        </Section>
      </main>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-ink-2 p-4">
      <h2 className="mb-3 text-[11px] font-medium tracking-[0.09em] text-silver-500 uppercase">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
