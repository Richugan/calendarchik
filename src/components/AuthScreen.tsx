"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { controlHeightClassName, inputClassName, labelClassName } from "@/components/ui/input";
import { cn } from "@/lib/cn";

type AuthScreenProps = {
  mode: "login" | "register";
  next: string;
};

const COPY = {
  login: {
    title: "Welcome back",
    subtitle: "Sign in to reach your calendar.",
    action: "Sign in",
    switchPrompt: "No account yet?",
    switchLabel: "Create one",
    switchHref: "/register",
  },
  register: {
    title: "Create your account",
    subtitle: "Just a username and a password. No email, no confirmation.",
    action: "Create account",
    switchPrompt: "Already registered?",
    switchLabel: "Sign in",
    switchHref: "/login",
  },
} as const;

export function AuthScreen({ mode, next }: AuthScreenProps) {
  const router = useRouter();
  const copy = COPY[mode];

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(payload.error ?? "Something went wrong. Try again.");
        return;
      }

      router.replace(next.startsWith("/") ? next : "/");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-5 py-12">
      {/* Soft silver glow keeps the pure-black page from feeling flat. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-silver-300/10 blur-[120px]"
      />

      <div className="relative w-full max-w-sm">
        <div className="mb-9 text-center">
          <h1 className="text-silver-sheen text-3xl font-semibold tracking-tight">Calendarchik</h1>
          <p className="mt-2 text-[13px] text-silver-500">Two clicks to a calendar event.</p>
        </div>

        <div className="rounded-2xl border border-line bg-ink-2/80 p-6 backdrop-blur">
          <h2 className="text-lg font-semibold tracking-tight text-silver-50">{copy.title}</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-silver-400">{copy.subtitle}</p>

          <form
            method="post"
            onSubmit={handleSubmit}
            className="mt-6 space-y-4"
            suppressHydrationWarning
          >
            <div className="space-y-1.5">
              <label htmlFor="username" className={labelClassName}>
                Username
              </label>
              <input
                id="username"
                name="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                minLength={3}
                placeholder="yourname"
                className={cn(inputClassName, controlHeightClassName)}
                suppressHydrationWarning
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className={labelClassName}>
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                required
                minLength={8}
                placeholder="at least 8 characters"
                className={cn(inputClassName, controlHeightClassName)}
                suppressHydrationWarning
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

            <Button type="submit" variant="primary" size="lg" disabled={pending} className="w-full">
              {pending ? "Please wait…" : copy.action}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-[13px] text-silver-500">
          {copy.switchPrompt}{" "}
          <Link
            href={copy.switchHref}
            className="font-medium text-silver-100 underline underline-offset-4 hover:text-white"
          >
            {copy.switchLabel}
          </Link>
        </p>
      </div>
    </main>
  );
}
