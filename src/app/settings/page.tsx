import { SettingsScreen } from "@/components/SettingsScreen";
import { requireUser } from "@/lib/auth";
import { getFeedUrls } from "@/lib/feed";

export const metadata = { title: "Settings · Calendarchik" };

export default async function SettingsPage() {
  const user = await requireUser();
  const feed = await getFeedUrls(user.feedToken);

  return (
    <SettingsScreen
      username={user.username}
      feed={feed}
      subscribed={user.subscribedAt !== null}
    />
  );
}
