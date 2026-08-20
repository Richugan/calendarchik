import { NextResponse } from "next/server";
import { generateFeedToken, hashPassword, startSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { credentialsSchema, firstIssueMessage } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const { username, password } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: { id: true },
  });

  if (existing) {
    return NextResponse.json({ error: "That username is already taken" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      username: username.toLowerCase(),
      passwordHash: await hashPassword(password),
      feedToken: generateFeedToken(),
    },
    select: { id: true, username: true },
  });

  await startSession(user.id);

  return NextResponse.json({ user }, { status: 201 });
}
