const SUBSCRIPTION_FLAG_KEY = "calendarchik:subscribed";

export function rememberSubscribed() {
  try {
    window.localStorage.setItem(SUBSCRIPTION_FLAG_KEY, "1");
  } catch {
    // Private mode can throw; the in-memory flag still covers this session.
  }
}

export function hasLocalSubscription() {
  try {
    return window.localStorage.getItem(SUBSCRIPTION_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

/** Persist on the server, then locally, so a reload does not ask again. */
export async function markSubscribed() {
  rememberSubscribed();
  await fetch("/api/me/subscription", { method: "POST" }).catch(() => {});
}
