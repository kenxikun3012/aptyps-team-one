"use client";

import Link from "next/link";
import { Headphones, Mic2, Radio, ArrowRight, LockKeyhole, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";

type Room = { id: string; name: string; description: string; category: string; speakers: number; listeners: number; isPrivate: boolean };

export function VoiceRoomDirectory() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const loadRooms = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const response = await fetch("/api/rooms", { signal });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Unable to load live rooms.");
      setRooms(data.rooms ?? []);
      setError("");
    } catch (loadError) {
      if (!(loadError instanceof DOMException && loadError.name === "AbortError")) setError("Unable to load live rooms.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadRooms(controller.signal), 0);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [loadRooms]);
  return (
    <FeatureShell active="rooms">
      <section className={styles.page} aria-labelledby="voice-directory-title">
        <div className={styles.head}>
          <div>
            <h1 id="voice-directory-title">Live rooms</h1>
            <p className={styles.lede}>Drop in, listen closely, and join conversations that feel like a room full of people.</p>
          </div>
          <Link href="/rooms/new" className="primary"><Mic2 size={17} />Start a room</Link>
        </div>
        {error && (
          <div role="alert" className={styles.alert}>
            <p>{error}</p>
            <button type="button" onClick={() => void loadRooms()} className={styles.textButton}>Retry</button>
          </div>
        )}
        <div className={styles.gridTwo} aria-label="Live voice rooms">
          {rooms.map((room) => (
            <Link key={room.id} href={`/rooms/${room.id}`} className={styles.card}>
              <div className={styles.cardTop}>
                <div className="app-icon voice"><Headphones size={22} /></div>
                <span className={styles.badge}><Radio size={12} /> Live</span>
              </div>
              <div className={styles.meta}>
                <span className={styles.badge}>{room.category}</span>
                <span>{room.isPrivate && <LockKeyhole size={13} />} {room.speakers} speakers · {room.listeners} listeners</span>
              </div>
              <h3>{room.name}</h3>
              <p>{room.description || "Join the conversation."}</p>
              <div className={styles.cardFoot}>
                <span><Users size={16} /> Join the room</span>
                <ArrowRight size={17} />
              </div>
            </Link>
          ))}
          {loading && <div className={styles.empty}><p>Finding live rooms…</p></div>}
          {!loading && !rooms.length && !error && (
            <div className={styles.empty}>
              <div className={styles.emptyIcon}><Headphones size={22} /></div>
              <h2>No live rooms right now</h2>
              <p>Start a room and invite your community in.</p>
              <Link href="/rooms/new" className="primary">Start a room <ArrowRight size={16} /></Link>
            </div>
          )}
        </div>
      </section>
    </FeatureShell>
  );
}
