"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { Brand, Language, StudyPhoto, ThemeToggle, useLanguage } from "./atu/shared";
import { burmese } from "./atu/copy";

type Mode = "sign-in" | "sign-up";

const englishForm = {
  welcome: "Welcome back",
  create: "Create an account",
  signUpIntro: "Join Atu Hlan to save your progress and share your work.",
  signInIntro: "Sign in to continue learning with Atu Hlan.",
  name: "Name",
  gender: "Gender",
  email: "Email",
  password: "Password",
  minimum: "At least 8 characters",
  show: "Show password",
  hide: "Hide password",
  error: "We couldn’t connect. Please try again.",
  unavailable: "Accounts are unavailable in this preview.",
  wait: "Please wait…",
  member: "Already a member?",
  newMember: "New to Atu Hlan?",
};

const burmeseForm: typeof englishForm = {
  welcome: "ပြန်လည်ကြိုဆိုပါတယ်",
  create: "အကောင့်ဖွင့်မယ်",
  signUpIntro: "သင်ယူမှုမှတ်တမ်း သိမ်းဆည်းဖို့နဲ့ လက်ရာတွေ မျှဝေဖို့ Atu Hlan မှာ ပါဝင်လိုက်ပါ။",
  signInIntro: "Atu Hlan မှာ ဆက်လေ့လာဖို့ အကောင့်ဝင်ပါ။",
  name: "အမည်",
  gender: "လိင်အမျိုးအစား",
  email: "အီးမေးလ်",
  password: "စကားဝှက်",
  minimum: "အနည်းဆုံး စာလုံး ၈ လုံး",
  show: "စကားဝှက် ပြရန်",
  hide: "စကားဝှက် ဖျောက်ရန်",
  error: "ချိတ်ဆက်၍ မရပါ။ ပြန်ကြိုးစားပါ။",
  unavailable: "ဤနမူနာတွင် အကောင့်ဝန်ဆောင်မှု မရနိုင်သေးပါ။",
  wait: "ခဏစောင့်ပါ…",
  member: "အကောင့်ရှိပြီးသားလား။",
  newMember: "Atu Hlan မှာ အကောင့်မရှိသေးဘူးလား။",
};

export function AuthForm({ mode, configured }: { mode: Mode; configured: boolean }) {
  const router = useRouter();
  const t = useLanguage();
  const copy = t === burmese ? burmeseForm : englishForm;
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isSignUp = mode === "sign-up";
  const action = isSignUp ? copy.create : t.signIn;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || loading) return;
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    setError("");
    setLoading(true);
    try {
      const gender = String(data.get("gender") || "");
      const result = isSignUp
        ? await authClient.signUp.email({ name: String(data.get("name")).trim(), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message || copy.error);
        return;
      }
      if (isSignUp && gender) await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ displayName: String(data.get("name")).trim(), gender }) });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError(copy.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="atu auth-page">
      <header>
        <div className="wrap">
          <Brand />
          <div className="nav-actions"><Language /><ThemeToggle /></div>
        </div>
      </header>
      <main>
        <StudyPhoto />
        <div className="wrap">
          <section className="glass auth-card">
            <h1>{isSignUp ? copy.create : copy.welcome}</h1>
            <p>{isSignUp ? copy.signUpIntro : copy.signInIntro}</p>
            <form onSubmit={submit}>
              <fieldset disabled={!configured || loading}>
                {isSignUp && (
                  <label>{copy.name}
                    <input required name="name" autoComplete="name" placeholder={t.learner} pattern=".*\S.*" />
                  </label>
                )}
                {isSignUp && <label>{copy.gender}<select required name="gender" defaultValue=""><option value="" disabled>{copy.gender}</option><option value="female">Female</option><option value="male">Male</option></select></label>}
                <label>{copy.email}
                  <input required name="email" type="email" autoComplete="email" placeholder="you@example.com" />
                </label>
                <div>
                  <label htmlFor="password">{copy.password}</label>
                  <div className="password">
                    <input required id="password" name="password" type={visible ? "text" : "password"}
                      minLength={8} autoComplete={isSignUp ? "new-password" : "current-password"}
                      placeholder={isSignUp ? copy.minimum : undefined} />
                    <button type="button" aria-label={visible ? copy.hide : copy.show} onClick={() => setVisible(!visible)}>
                      {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                </div>
              </fieldset>
              {error && <p role="alert">{error}</p>}
              {configured ? (
                <button className="primary" disabled={loading}>{loading ? copy.wait : action}<ArrowRight size={18} /></button>
              ) : (
                <>
                  <p>{copy.unavailable}</p>
                  <Link href="/?preview=home" className="primary">{t.preview}<ArrowRight size={18} /></Link>
                </>
              )}
              <p>
                {isSignUp ? copy.member : copy.newMember}{" "}
                <Link href={isSignUp ? "/auth/sign-in" : "/auth/sign-up"}>{isSignUp ? t.signIn : copy.create}</Link>
              </p>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
