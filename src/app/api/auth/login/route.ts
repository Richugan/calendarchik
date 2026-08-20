import { NextResponse } from "next/server";
import { startSession, verifyPassword } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { credentialsSchema, firstIssueMessage } from "@/lib/validation";

export async function POST(request: Request) {
  const parsed = credentialsSchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: firstIssueMessage(parsed.error) }, { status: 400 });
  }

  const { username, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
  });

  // Compare against a dummy hash when the user is missing so that a wrong
  // username and a wrong password take the same amount of time to answer.
  const passwordHash = user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv";
  const passwordMatches = await verifyPassword(password, passwordHash);

  if (!user || !passwordMatches) {
    return NextResponse.json({ error: "Incorrect username or password" }, { status: 401 });
  }

  await startSession(user.id);

  return NextResponse.json({ user: { id: user.id, username: user.username } });
}
