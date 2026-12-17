import { connection } from "next/server";
import { AuthForm } from "@/components/auth-form";

export default async function SignInPage() {
  await connection();
  return <AuthForm mode="sign-in" configured={Boolean(process.env.NEON_AUTH_BASE_URL)} />;
}
