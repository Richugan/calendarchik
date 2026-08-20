import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { serializeEvent } from "@/lib/events";
import { floatingToStored } from "@/lib/floating";
import { firstIssueMessage, updateEventSchema } from "@/lib/validation";

export async function PATCH(request: Request, { params }: RouteContext<"/api/events/[id]">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await params;

  const parsed = updateEventSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const existing = await prisma.event.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  const { category, title, startsAt, endsAt, notes } = parsed.data;
  const nextStart = startsAt ? floatingToStored(startsAt) : existing.startsAt;
  const nextEnd = endsAt ? floatingToStored(endsAt) : existing.endsAt;

  if (nextEnd <= nextStart) {
    return NextResponse.json({ error: "End time must be after the start time" }, { status: 400 });
  }

  const event = await prisma.event.update({
    where: { id: existing.id },
    data: {
      category: category ?? existing.category,
      title: title ?? existing.title,
      startsAt: nextStart,
      endsAt: nextEnd,
      notes: notes ?? existing.notes,
      // Subscribed clients ignore a repeated UID unless SEQUENCE has advanced.
      sequence: { increment: 1 },
    },
  });

  return NextResponse.json({ event: serializeEvent(event) });
}

export async function DELETE(_request: Request, { params }: RouteContext<"/api/events/[id]">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { id } = await params;

  const existing = await prisma.event.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!existing) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  // Keep the row so the ICS feed can emit STATUS:CANCELLED for this UID.
  // Apple Calendar ignores events that simply vanish from a subscribed feed.
  await prisma.event.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), sequence: { increment: 1 } },
  });

  return NextResponse.json({ ok: true });
}
