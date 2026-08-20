import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { generateEventUid, serializeEvent } from "@/lib/events";
import { floatingToStored, isFloatingDateTime } from "@/lib/floating";
import { createEventSchema, firstIssueMessage } from "@/lib/validation";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  // The window is a pair of floating wall clocks, matching how the rows are
  // stored; an out-of-format value is ignored rather than silently narrowing
  // the result to nothing.
  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  const windowed = start !== null && end !== null && isFloatingDateTime(start) && isFloatingDateTime(end);

  const where = {
    userId: user.id,
    deletedAt: null,
    ...(windowed
      ? {
          startsAt: { lte: floatingToStored(end) },
          endsAt: { gte: floatingToStored(start) },
        }
      : {}),
  };

  const events = await prisma.event.findMany({ where, orderBy: { startsAt: "asc" } });

  return NextResponse.json({ events: events.map(serializeEvent) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = createEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const { category, title, startsAt, endsAt, notes } = parsed.data;

  const event = await prisma.event.create({
    data: {
      userId: user.id,
      uid: generateEventUid(),
      category,
      title,
      startsAt: floatingToStored(startsAt),
      endsAt: floatingToStored(endsAt),
      notes,
    },
  });

  return NextResponse.json({ event: serializeEvent(event) }, { status: 201 });
}
