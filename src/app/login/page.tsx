import { AuthScreen } from "@/components/AuthScreen";

export const metadata = { title: "Sign in · Calendarchik" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <AuthScreen mode="login" next={typeof next === "string" ? next : "/"} />;
}
