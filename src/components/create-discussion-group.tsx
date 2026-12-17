"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";

export function CreateDiscussionGroup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/groups", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), description: form.get("description"), category: form.get("category"), visibility: form.get("visibility"), joinPolicy: form.get("joinPolicy"), rules: form.get("rules") }) });
    const data = await response.json().catch(() => ({})); setLoading(false);
    if (!response.ok) { setError(data.error ?? "Unable to create group."); return; }
    router.push(`/groups/${data.group.id}`);
  }
  return (
    <FeatureShell active="groups">
      <section className={styles.page}>
        <Link href="/groups" className={styles.back}><ArrowLeft size={16} /> Discussion groups</Link>
        <div className={styles.intro}>
          <h1>Create a discussion group</h1>
          <p className={styles.lede}>Bring together people with a shared interest.</p>
        </div>
        <form onSubmit={submit} className={styles.form}>
          {error && <p role="alert" className={styles.alert}>{error}</p>}
          <div>
            <h2>Give your group a home</h2>
            <p className={styles.lede}>A clear name and description help the right people find you.</p>
          </div>
          <div className={styles.formFields}>
            <label className={styles.field}>Group name<input name="name" required minLength={2} maxLength={80} placeholder="Women building with technology" /></label>
            <label className={styles.field}>Description<textarea name="description" maxLength={500} rows={4} placeholder="What will members talk about?" /></label>
            <label className={styles.field}>Category<input name="category" defaultValue="general" maxLength={40} /></label>
            <div className={styles.split}>
              <label className={styles.field}>Visibility<select name="visibility"><option value="public">Public</option><option value="private">Private</option></select></label>
              <label className={styles.field}>Join policy<select name="joinPolicy" defaultValue="open"><option value="open">Anyone can join</option><option value="approval">Approval required</option><option value="invite_only">Invite only</option></select></label>
            </div>
            <label className={styles.field}>Group rules<span className={styles.optional}>optional</span><textarea name="rules" maxLength={2000} rows={3} placeholder="Be kind, stay on topic…" /></label>
            <div className={styles.note}><ShieldCheck size={18} /> You can update your group settings after creating it.</div>
          </div>
          <div className={styles.actions}>
            <Link href="/groups" className="secondary"><ArrowLeft size={16} /> Cancel</Link>
            <button disabled={loading} className="primary">{loading ? "Creating…" : "Create group"}<ArrowRight size={17} /></button>
          </div>
        </form>
      </section>
    </FeatureShell>
  );
}
