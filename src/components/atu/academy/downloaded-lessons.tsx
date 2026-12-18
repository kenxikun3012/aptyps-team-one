"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Pause, Play, Trash2, Volume2 } from "lucide-react";
import { formatTime } from "./lesson-audio-controls";
import { listDownloadedAudio, removeDownloadedAudio, saveDownloadedAudio, type DownloadedAudioLesson } from "./academy-audio-storage";
import styles from "./academy.module.css";

export function DownloadedLessons({ myanmar }: { myanmar: boolean }) {
  const [items, setItems] = useState<DownloadedAudioLesson[]>([]);
  const [error, setError] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<Record<string, number>>({});
  const [durationByKey, setDurationByKey] = useState<Record<string, number>>({});
  const [speed, setSpeed] = useState<Record<string, number>>({});
  const [volume, setVolume] = useState<Record<string, number>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const refresh = useCallback(async () => {
    try { setItems(await listDownloadedAudio()); setError(""); }
    catch { setError(myanmar ? "ဒေါင်းလုဒ်များကို ဤစက်မှ ဖတ်၍မရပါ။" : "Downloaded lessons are unavailable in this browser."); }
  }, [myanmar]);
  useEffect(() => { void refresh(); const handler = () => void refresh(); window.addEventListener("atu-academy-downloads-changed", handler); return () => window.removeEventListener("atu-academy-downloads-changed", handler); }, [refresh]);
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const item of items) next[item.key] = URL.createObjectURL(item.audio);
    setUrls(next);
    return () => Object.values(next).forEach(URL.revokeObjectURL);
  }, [items]);

  async function deleteItem(item: DownloadedAudioLesson) {
    try { await removeDownloadedAudio(item.key); setItems(current => current.filter(entry => entry.key !== item.key)); window.dispatchEvent(new CustomEvent("atu-academy-downloads-changed")); }
    catch { setError(myanmar ? "သင်ခန်းစာကို ပယ်ဖျက်၍မရပါ။" : "Could not remove this downloaded lesson."); }
  }
  async function persist(item: DownloadedAudioLesson, position: number, duration = item.duration) {
    setCurrentTime(current => ({ ...current, [item.key]: position }));
    try { await saveDownloadedAudio({ ...item, position, duration }); } catch { /* playback remains available until this page closes */ }
  }

  return <section className={styles.downloadedLessons} aria-label={myanmar ? "ဒေါင်းလုဒ်လုပ်ထားသော သင်ခန်းစာများ" : "Downloaded lessons"}>
    <div className={styles.downloadedHeader}><div><span className={styles.downloadedIcon}><Download size={17} /></span><div><h3>{myanmar ? "ဒေါင်းလုဒ်လုပ်ထားသော သင်ခန်းစာများ" : "Downloaded Lessons"}</h3><p>{myanmar ? "ဤစက်တွင် သိမ်းဆည်းထားပြီး အင်တာနက်မရှိလည်း နားထောင်နိုင်သည်။" : "Saved on this device for listening offline."}</p></div></div><span className={styles.tabCount}>{items.length}</span></div>
    {error && <p className={styles.notice} role="status">{error}</p>}
    {items.length === 0 && !error && <p className={styles.downloadedEmpty}>{myanmar ? "သင်ခန်းစာအသံဖိုင်များကို ဒေါင်းလုဒ်လုပ်ပါက ဤနေရာတွင် ပေါ်လာပါမည်။" : "Lessons you download will appear here for offline playback."}</p>}
    <div className={styles.downloadedList}>{items.map(item => <article key={item.key} className={styles.downloadedItem}>
      <div className={styles.downloadedItemHeading}><span className={styles.downloadedIcon}><Volume2 size={16} /></span><div><strong lang={myanmar ? "my" : "en"}>{myanmar ? item.titleMy : item.title}</strong><small>{myanmar ? (item.language === "my" ? "မြန်မာ" : "အင်္ဂလိပ်") : (item.language === "my" ? "Burmese" : "English")} · {myanmar ? "ဒေါင်းလုဒ်ပြီးပါပြီ" : "Downloaded"}</small></div><button type="button" className={styles.audioRemoveButton} onClick={() => void deleteItem(item)} aria-label={myanmar ? "ဒေါင်းလုဒ်ကို ပယ်ဖျက်ရန်" : "Remove download"}><Trash2 size={15} /></button></div>
      <audio id={"offline-audio-" + item.key} src={urls[item.key]} className={styles.hiddenAudio} preload="metadata" onLoadedMetadata={event => { const player = event.currentTarget; const mediaDuration = Number.isFinite(player.duration) ? player.duration : 0; player.currentTime = item.position || 0; setDurationByKey(current => ({ ...current, [item.key]: mediaDuration })); void persist(item, item.position || 0, mediaDuration); }} onTimeUpdate={event => { const player = event.currentTarget; const mediaDuration = Number.isFinite(player.duration) ? player.duration : 0; setDurationByKey(current => ({ ...current, [item.key]: mediaDuration })); void persist(item, player.currentTime, mediaDuration); }} onPlay={() => setPlaying(item.key)} onPause={() => setPlaying(current => current === item.key ? null : current)} onEnded={() => setPlaying(null)} />
      <div className={styles.audioPlayer}><button type="button" className={styles.audioPlayButton} onClick={() => { const player = document.getElementById("offline-audio-" + item.key) as HTMLAudioElement | null; if (player?.paused) void player.play(); else player?.pause(); }} aria-label={playing === item.key ? (myanmar ? "ရပ်ရန်" : "Pause") : (myanmar ? "ဖွင့်ရန်" : "Play")}>{playing === item.key ? <Pause size={16} /> : <Play size={16} />}</button>
        <span className={styles.audioTime}>{formatTime(currentTime[item.key] ?? item.position)}</span><input className={styles.audioSeek} type="range" min={0} max={durationByKey[item.key] ?? item.duration} step={0.1} value={Math.min(currentTime[item.key] ?? item.position, durationByKey[item.key] ?? item.duration)} aria-label={myanmar ? "အသံဖွင့်နေရာ" : "Seek audio"} onChange={event => { const player = document.getElementById("offline-audio-" + item.key) as HTMLAudioElement | null; const value = Number(event.target.value); if (player) player.currentTime = value; void persist(item, value); }} /><span className={styles.audioTime}>{formatTime(durationByKey[item.key] ?? item.duration)}</span>
        <Volume2 size={15} /><input className={styles.audioVolume} type="range" min={0} max={1} step={0.05} value={volume[item.key] ?? 1} aria-label={myanmar ? "အသံပမာဏ" : "Volume"} onChange={event => { const value = Number(event.target.value); setVolume(current => ({ ...current, [item.key]: value })); const player = document.getElementById("offline-audio-" + item.key) as HTMLAudioElement | null; if (player) player.volume = value; }} />
        <label className={styles.audioSpeed}><span>{myanmar ? "အမြန်နှုန်း" : "Speed"}</span><select value={speed[item.key] ?? 1} onChange={event => { const value = Number(event.target.value); setSpeed(current => ({ ...current, [item.key]: value })); const player = document.getElementById("offline-audio-" + item.key) as HTMLAudioElement | null; if (player) player.playbackRate = value; }}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option></select></label>
      </div>
      <details className={styles.offlineText}><summary>{myanmar ? "သင်ခန်းစာစာသား" : "Lesson text"}</summary><p lang={item.language === "my" ? "my" : "en"}>{item.lessonText}</p></details>
    </article>)}</div>
  </section>;
}
