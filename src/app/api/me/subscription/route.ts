import { NextResponse } from "next/server";
import { generateFeedToken, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getFeedUrls } from "@/lib/feed";

/** Records that the user has opened the subscribe link at least once. */
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  if (!user.subscribedAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { subscribedAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true });
}

/**
 * Rotates the feed token, which immediately breaks any existing subscription.
 * Used if the URL leaks.
 */
export async function PUT() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { feedToken: generateFeedToken(), subscribedAt: null },
  });

  return NextResponse.json({ feed: await getFeedUrls(updated.feedToken) });
}
