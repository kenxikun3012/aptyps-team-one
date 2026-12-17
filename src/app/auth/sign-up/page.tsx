import { connection } from "next/server";
import { AuthForm } from "@/components/auth-form";

export default async function SignUpPage() {
  await connection();
  return <AuthForm mode="sign-up" configured={Boolean(process.env.NEON_AUTH_BASE_URL)} />;
}
