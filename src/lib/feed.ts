import { headers } from "next/headers";

function parseConfiguredOrigin(raw: string | undefined): string | null {
  if (!raw) return null;

  // People often paste the whole assignment onto an existing KEY= line, or
  // leave wrapping quotes in. Either way the result is not an origin.
  let value = raw.trim().replace(/^['"]|['"]$/g, "");
  value = value.replace(/^NEXT_PUBLIC_APP_URL\s*=\s*/i, "").replace(/^['"]|['"]$/g, "");
  value = value.replace(/\/+$/, "");

  if (!/^https?:\/\/[^\s/]+/i.test(value)) return null;
  return value;
}

/**
 * Absolute origin of this deployment. Prefers the explicit env var so the
 * subscription URL handed to an iPhone stays stable, and falls back to the
 * incoming request's forwarded host (which is what Vercel sets).
 */
export async function getAppOrigin(): Promise<string> {
  const configured = parseConfiguredOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (configured) return configured;

  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "localhost:3000";
  const protocol =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  return `${protocol}://${host}`;
}

export type FeedUrls = {
  /** Tapped on iOS, this opens Apple Calendar's native subscribe sheet. */
  webcal: string;
  /** Same feed over plain HTTPS, for clients that reject the webcal scheme. */
  https: string;
};

export function buildFeedUrls(origin: string, feedToken: string): FeedUrls {
  const https = `${origin}/api/feed/${feedToken}.ics`;
  return { https, webcal: https.replace(/^https?:/, "webcal:") };
}

export async function getFeedUrls(feedToken: string): Promise<FeedUrls> {
  return buildFeedUrls(await getAppOrigin(), feedToken);
}
