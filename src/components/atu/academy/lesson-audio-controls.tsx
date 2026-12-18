"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, Trash2, Volume2, VolumeX, X } from "lucide-react";
import type { CourseLesson } from "./lesson-data";
import { audioLessonKey, getDownloadedAudio, getDownloadedAudioAsset, lessonNarrationPaths, lessonNarrationText, removeDownloadedAudio, saveDownloadedAudio, type AudioLanguage, type DownloadedAudioLesson } from "./academy-audio-storage";
import styles from "./academy.module.css";

export function LessonAudioControls({ courseId, lesson, myanmar }: { courseId: string; lesson: CourseLesson; myanmar: boolean }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [language, setLanguage] = useState<AudioLanguage>(myanmar ? "my" : "en");
  const [available, setAvailable] = useState<Record<AudioLanguage, boolean>>({ en: false, my: false });
  const [sourcePaths, setSourcePaths] = useState<Record<AudioLanguage, string | null>>({ en: null, my: null });
  const [downloaded, setDownloaded] = useState<DownloadedAudioLesson | null>(null);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [volume, setVolume] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState("");
  const [localUrl, setLocalUrl] = useState("");
  const key = audioLessonKey(lesson.id, language);
  const hasDownload = downloaded?.language === language;
  const labels = myanmar
    ? { listen: "နားထောင်ရန်", download: "ဒေါင်းလုဒ်", unavailable: "အသံဖိုင် မရရှိသေးပါ", downloaded: "ဒေါင်းလုဒ်ပြီးပါပြီ", remove: "ပယ်ဖျက်ရန်", error: "အသံဖိုင်ကို ဖွင့်၍မရပါ။", storage: "ဤစက်တွင် သိမ်းဆည်း၍မရပါ။ သိုလှောင်မှုနေရာကို စစ်ဆေးပါ။", downloadFailed: "ဒေါင်းလုဒ် မအောင်မြင်ပါ။ အင်တာနက်ချိတ်ဆက်မှုကို စစ်ဆေးပါ။", english: "အင်္ဂလိပ်", burmese: "မြန်မာ", play: "ဖွင့်ရန်", pause: "ရပ်ရန်", speed: "အမြန်နှုန်း", volume: "အသံပမာဏ" }
    : { listen: "Listen", download: "Download", unavailable: "Audio unavailable", downloaded: "Downloaded", remove: "Remove", error: "This audio could not be played.", storage: "Could not save on this device. Check available storage.", downloadFailed: "Download failed. Check your internet connection.", english: "English", burmese: "Burmese", play: "Play", pause: "Pause", speed: "Speed", volume: "Volume" };

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const local = await getDownloadedAudio(key);
        if (active) setDownloaded(local ?? null);
      } catch { if (active) setDownloaded(null); }
    })();
    return () => { active = false; };
  }, [key]);

  useEffect(() => {
    let active = true;
    const check = async (lang: AudioLanguage) => {
      const cached = await getDownloadedAudio(audioLessonKey(lesson.id, lang)).catch(() => undefined);
      if (cached?.audioAssetId) return cached.audioAssetId;
      for (const path of lessonNarrationPaths(courseId, lesson, lang)) {
        try {
          const response = await fetch(path, { method: "HEAD", cache: "no-store" });
          if (response.ok && response.headers.get("content-type")?.startsWith("audio/") === true) return path;
        } catch { /* continue to the shared demo audio path */ }
      }
      return null;
    };
    void Promise.all([check("en"), check("my")]).then(([en, my]) => { if (active) { setSourcePaths({ en, my }); setAvailable({ en: Boolean(en), my: Boolean(my) }); } });
    return () => { active = false; };
  }, [courseId, lesson]);

  useEffect(() => {
    if (!downloaded?.audio) { setLocalUrl(""); return; }
    const url = URL.createObjectURL(downloaded.audio);
    setLocalUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [downloaded?.audio]);

  useEffect(() => {
    if (!open || !audioRef.current) return;
    if (downloaded?.language === language) {
      audioRef.current.src = localUrl;
      audioRef.current.currentTime = downloaded.position || 0;
    } else {
      audioRef.current.src = sourcePaths[language] ?? "";
      audioRef.current.currentTime = 0;
    }
  }, [open, language, downloaded?.key, downloaded?.language, localUrl, courseId, lesson.id, lesson.index, sourcePaths[language]]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = volume;
    audioRef.current.playbackRate = speed;
  }, [volume, speed]);

  async function persistPosition(nextPosition: number, nextDuration = duration) {
    const existing = (downloaded?.language === language ? downloaded : undefined) ?? await getDownloadedAudio(key).catch(() => undefined);
    if (!existing) return;
    setDownloaded({ ...existing, position: nextPosition, duration: nextDuration });
    try { await saveDownloadedAudio({ ...existing, position: nextPosition, duration: nextDuration }); }
    catch { /* the browser can still continue the current playback session */ }
  }

  async function togglePlayback() {
    const player = audioRef.current;
    if (!player) return;
    if (playing) { player.pause(); setPlaying(false); return; }
    try { await player.play(); setPlaying(true); setStatus(""); }
    catch { setPlaying(false); setStatus(labels.unavailable); }
  }

  async function downloadAudio() {
    if (hasDownload) return;
    setProgress(0);
    setStatus("");
    try {
      const audioAssetId = sourcePaths[language];
      if (!audioAssetId) throw new Error("Narration file unavailable.");
      const reusedAsset = await getDownloadedAudioAsset(audioAssetId);
      let audio = reusedAsset?.audio;
      if (!audio) {
        const response = await fetch(audioAssetId, { cache: "no-store" });
        if (!response.ok || !response.body) throw new Error("Narration file unavailable.");
        const total = Number(response.headers.get("content-length")) || 0;
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            setProgress(total > 0 ? Math.min(99, Math.round(received / total * 100)) : 0);
          }
        }
        if (navigator.storage?.estimate) {
          const estimate = await navigator.storage.estimate();
          if (estimate.quota && estimate.usage !== undefined && received > estimate.quota - estimate.usage) throw new Error("Storage quota exceeded.");
        }
        const buffer = new ArrayBuffer(received);
        const completeAudio = new Uint8Array(buffer);
        let offset = 0;
        for (const chunk of chunks) { completeAudio.set(chunk, offset); offset += chunk.byteLength; }
        audio = new Blob([buffer], { type: response.headers.get("content-type") || "audio/mpeg" });
      }
      if (!audio) throw new Error("Downloaded audio could not be read.");
      const item: DownloadedAudioLesson = {
        key, courseId, lessonId: lesson.id, title: lesson.title, titleMy: lesson.titleMy, language, audioAssetId, audio,
        lessonText: lessonNarrationText(lesson, language), position: 0, duration: 0, downloadedAt: new Date().toISOString(),
      };
      await saveDownloadedAudio(item);
      setDownloaded(item);
      setAvailable(value => ({ ...value, [language]: true }));
      setProgress(null);
      setStatus(labels.downloaded);
      window.dispatchEvent(new CustomEvent("atu-academy-downloads-changed"));
    } catch (error) {
      setProgress(null);
      setStatus(error instanceof Error && /unavailable/i.test(error.message) ? labels.unavailable : error instanceof Error && /quota|storage/i.test(error.message) ? labels.storage : labels.downloadFailed);
    }
  }

  async function removeAudio() {
    if (!downloaded) return;
    try {
      await removeDownloadedAudio(downloaded.key);
      setDownloaded(null);
      setStatus("");
      window.dispatchEvent(new CustomEvent("atu-academy-downloads-changed"));
    } catch { setStatus(labels.storage); }
  }

  const isAvailable = hasDownload || available[language];
  return <div className={styles.audioControls}>
    <div className={styles.audioActions}>
      <label className={styles.audioLanguage}><span className={styles.srOnly}>{myanmar ? "အသံဘာသာစကား" : "Audio language"}</span>
        <select aria-label={myanmar ? "အသံဘာသာစကား" : "Audio language"} value={language} onChange={event => { setLanguage(event.target.value as AudioLanguage); setStatus(""); }}>
          <option value="en">{labels.english}{available.en || downloaded?.language === "en" ? "" : ` · ${labels.unavailable}`}</option>
          <option value="my">{labels.burmese}{available.my || downloaded?.language === "my" ? "" : ` · ${labels.unavailable}`}</option>
        </select>
      </label>
      <button type="button" className={styles.audioSmallButton} onClick={() => { setOpen(value => !value); setStatus(""); }} disabled={!isAvailable} aria-expanded={open} title={isAvailable ? labels.listen : labels.unavailable}>
        {open ? <X size={14} /> : <Volume2 size={14} />}{open ? (myanmar ? "ပိတ်ရန်" : "Close") : labels.listen}
      </button>
      {hasDownload ? <><span className={`${styles.audioSmallButton} ${styles.audioDownloaded}`}><Download size={14} />{labels.downloaded}</span><button type="button" className={styles.audioSmallButton} onClick={() => void removeAudio()} title={labels.remove}><Trash2 size={14} />{labels.remove}</button></> : <button type="button" className={styles.audioSmallButton} onClick={() => void downloadAudio()} disabled={!isAvailable || progress !== null} title={labels.download}>
        <Download size={14} />{progress !== null ? (progress > 0 ? `${progress}%` : `${labels.download}…`) : labels.download}
      </button>}
    </div>
    {!isAvailable && <span className={styles.audioUnavailable} role="status">{labels.unavailable}</span>}
    {progress !== null && <progress className={styles.audioProgress} max={100} value={progress} aria-label={myanmar ? "ဒေါင်းလုဒ်တိုးတက်မှု" : "Download progress"} />}
    {status && <span className={styles.audioStatus} role="status">{status}</span>}
    {open && isAvailable && <div className={styles.audioPlayer}>
        <audio ref={audioRef} preload="metadata" onLoadedMetadata={event => { const media = event.currentTarget; setDuration(Number.isFinite(media.duration) ? media.duration : 0); const resume = downloaded?.language === language ? downloaded.position : 0; if (resume > 0) media.currentTime = resume; }} onTimeUpdate={event => { const media = event.currentTarget; setPosition(media.currentTime); void persistPosition(media.currentTime, Number.isFinite(media.duration) ? media.duration : 0); }} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)} onEnded={() => setPlaying(false)} onError={() => { setPlaying(false); setStatus(labels.error); }} />
      <button type="button" className={styles.audioPlayButton} onClick={() => void togglePlayback()} aria-label={playing ? labels.pause : labels.play}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
      <span className={styles.audioTime}>{formatTime(position)}</span>
      <input className={styles.audioSeek} type="range" min={0} max={duration || 0} step={0.1} value={Math.min(position, duration || position)} aria-label={myanmar ? "အသံဖွင့်နေရာ" : "Seek audio"} onChange={event => { const value = Number(event.target.value); setPosition(value); if (audioRef.current) audioRef.current.currentTime = value; void persistPosition(value); }} />
      <span className={styles.audioTime}>{formatTime(duration)}</span>
      {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
      <input className={styles.audioVolume} type="range" min={0} max={1} step={0.05} value={volume} aria-label={labels.volume} onChange={event => setVolume(Number(event.target.value))} />
      <label className={styles.audioSpeed}><span>{labels.speed}</span><select value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value={0.75}>0.75×</option><option value={1}>1×</option><option value={1.25}>1.25×</option><option value={1.5}>1.5×</option></select></label>
    </div>}
  </div>;
}

export function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
