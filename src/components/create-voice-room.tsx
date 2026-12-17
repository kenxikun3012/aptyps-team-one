"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mic2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";

export function CreateVoiceRoom() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/rooms", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: form.get("name"), description: form.get("description"), category: form.get("category"), isPrivate: form.get("isPrivate") === "on", maxParticipants: Number(form.get("maxParticipants")) }) });
    const data = await response.json().catch(() => ({})); setLoading(false);
    if (!response.ok) { setError(data.error ?? "Unable to create room."); return; }
    router.push(`/rooms/${data.room.id}`);
  }
  return (
    <FeatureShell active="rooms">
      <section className={styles.page}>
        <Link href="/rooms" className={styles.back}><ArrowLeft size={16} /> Live rooms</Link>
        <div className={styles.intro}>
          <h1>Create a room</h1>
          <p className={styles.lede}>Start a thoughtful conversation with your community.</p>
        </div>
        <form onSubmit={submit} className={styles.form}>
          {error && <p role="alert" className={styles.alert}>{error}</p>}
          <div>
            <div className="app-icon voice"><Mic2 size={25} /></div>
            <h2>Set the tone for your room</h2>
            <p className={styles.lede}>Give people enough context to decide whether they want to drop in.</p>
          </div>
          <div className={styles.formFields}>
            <label className={styles.field}>Room name<input name="name" required maxLength={120} placeholder="Career stories over coffee" /></label>
            <label className={styles.field}>Description<textarea name="description" maxLength={500} rows={4} placeholder="What are we talking about?" /></label>
            <div className={styles.split}>
              <label className={styles.field}>Category<input name="category" defaultValue="community" maxLength={40} /></label>
              <label className={styles.field}>Participant limit<input name="maxParticipants" type="number" min={2} max={1000} defaultValue={100} /></label>
            </div>
            <label className={styles.check}><input name="isPrivate" type="checkbox" /><span>Private room<small>Only people with access can join the conversation.</small></span></label>
            <div className={styles.note}><ShieldCheck size={18} /> You can manage speakers and requests once the room is live.</div>
          </div>
          <div className={styles.actions}>
            <Link href="/rooms" className="secondary"><ArrowLeft size={16} /> Cancel</Link>
            <button disabled={loading} className="primary">{loading ? "Starting…" : "Start live room"}<ArrowRight size={17} /></button>
          </div>
        </form>
      </section>
    </FeatureShell>
  );
}
