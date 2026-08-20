import { prisma } from "@/lib/db";
import { buildCalendar } from "@/lib/ics";
import { storedToFloating } from "@/lib/floating";
import { eventLabel, type Category } from "@/lib/categories";

// Apple Calendar polls this on its own schedule; it must never be cached.
export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Read-only .ics feed for one user, authenticated purely by the unguessable
 * token in the path. Requested by Apple Calendar as an anonymous client, so
 * `proxy.ts` deliberately lets this route through without a session.
 */
export async function GET(_request: Request, { params }: RouteContext<"/api/feed/[token]">) {
  const { token } = await params;

  // The URL ends in `.ics` so that iOS recognises it as a calendar.
  const feedToken = token.replace(/\.ics$/i, "");
  const tombstoneAfter = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

  const user = await prisma.user.findUnique({
    where: { feedToken },
    include: {
      events: {
        where: {
          OR: [{ deletedAt: null }, { deletedAt: { gte: tombstoneAfter } }],
        },
        orderBy: { startsAt: "asc" },
      },
    },
  });

  if (!user) {
    return new Response("Calendar not found", { status: 404 });
  }

  const body = buildCalendar({
    name: "Calendarchik",
    description: `Events for ${user.username}`,
    refreshInterval: "PT15M",
    events: user.events.map((event) => ({
      uid: event.uid,
      summary: eventLabel({ title: event.title, category: event.category as Category }),
      description: event.notes || undefined,
      startsAt: storedToFloating(event.startsAt),
      endsAt: storedToFloating(event.endsAt),
      sequence: event.sequence,
      status: event.deletedAt ? "CANCELLED" : "CONFIRMED",
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    })),
  });

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="calendarchik.ics"',
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
