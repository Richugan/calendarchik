import { AuthScreen } from "@/components/AuthScreen";

export const metadata = { title: "Create account · Calendarchik" };

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const { next } = await searchParams;
  return <AuthScreen mode="register" next={typeof next === "string" ? next : "/"} />;
}
