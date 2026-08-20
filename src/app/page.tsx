import { CalendarShell } from "@/components/calendar/CalendarShell";
import { requireUser } from "@/lib/auth";
import { getFeedUrls } from "@/lib/feed";

export const metadata = { title: "Calendar · Calendarchik" };

export default async function CalendarPage() {
  const user = await requireUser();
  const feed = await getFeedUrls(user.feedToken);

  return (
    <CalendarShell
      username={user.username}
      feed={feed}
      initiallySubscribed={user.subscribedAt !== null}
    />
  );
}
