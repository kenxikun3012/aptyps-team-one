import type { CourseLesson } from "./lesson-data";

export type AudioLanguage = "en" | "my";
export type DownloadedAudioLesson = {
  key: string;
  courseId: string;
  lessonId: string;
  title: string;
  titleMy: string;
  language: AudioLanguage;
  audioAssetId: string;
  audio: Blob;
  lessonText: string;
  position: number;
  duration: number;
  downloadedAt: string;
};

const DATABASE = "atu-hlan-academy-audio-v1";
const STORE = "lessons";
const AUDIO_STORE = "audio-files";
type StoredLesson = Omit<DownloadedAudioLesson, "audio"> & { audio?: Blob };
type StoredAudio = { id: string; audio: Blob };
export const audioLessonKey = (lessonId: string, language: AudioLanguage) => `${lessonId}::${language}`;

function openAudioDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("Offline storage is unavailable in this browser."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 2);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "key" });
      if (!request.result.objectStoreNames.contains(AUDIO_STORE)) request.result.createObjectStore(AUDIO_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open offline storage."));
  });
}

export async function getDownloadedAudio(key: string): Promise<DownloadedAudioLesson | undefined> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, AUDIO_STORE], "readonly");
    let result: DownloadedAudioLesson | undefined;
    const request = tx.objectStore(STORE).get(key);
    request.onsuccess = () => {
      const stored = request.result as StoredLesson | undefined;
      if (!stored) return;
      if (stored.audio) { result = stored as DownloadedAudioLesson; return; }
      const assetRequest = tx.objectStore(AUDIO_STORE).get(stored.audioAssetId) as IDBRequest<StoredAudio | undefined>;
      assetRequest.onsuccess = () => { if (assetRequest.result) result = { ...stored, audio: assetRequest.result.audio }; };
    };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not read offline lesson.")); };
  });
}

export async function getDownloadedAudioAsset(id: string): Promise<StoredAudio | undefined> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, "readonly");
    const request = tx.objectStore(AUDIO_STORE).get(id) as IDBRequest<StoredAudio | undefined>;
    let result: StoredAudio | undefined;
    request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => { db.close(); resolve(result); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not read downloaded audio.")); };
  });
}

export async function listDownloadedAudio(): Promise<DownloadedAudioLesson[]> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, AUDIO_STORE], "readonly");
    const lessonsRequest = tx.objectStore(STORE).getAll();
    const audioRequest = tx.objectStore(AUDIO_STORE).getAll() as IDBRequest<StoredAudio[]>;
    let result: DownloadedAudioLesson[] = [];
    tx.oncomplete = () => {
      const audioById = new Map(audioRequest.result.map(item => [item.id, item.audio]));
      result = (lessonsRequest.result as StoredLesson[]).flatMap(item => {
        const audio = item.audio ?? audioById.get(item.audioAssetId);
        return audio ? [{ ...item, audio } as DownloadedAudioLesson] : [];
      }).sort((a, b) => b.downloadedAt.localeCompare(a.downloadedAt));
      db.close();
      resolve(result);
    };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not list offline lessons.")); };
  });
}

export async function saveDownloadedAudio(item: DownloadedAudioLesson): Promise<void> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, AUDIO_STORE], "readwrite");
    const { audio, ...metadata } = item;
    tx.objectStore(AUDIO_STORE).put({ id: item.audioAssetId, audio } satisfies StoredAudio);
    tx.objectStore(STORE).put(metadata);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not save the downloaded lesson.")); };
    tx.onabort = () => { db.close(); reject(tx.error ?? new Error("Offline storage is full or unavailable.")); };
  });
}

export async function removeDownloadedAudio(key: string): Promise<void> {
  const db = await openAudioDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE, AUDIO_STORE], "readwrite");
    const lessonStore = tx.objectStore(STORE);
    const audioStore = tx.objectStore(AUDIO_STORE);
    const existingRequest = lessonStore.get(key);
    const allRequest = lessonStore.getAll();
    existingRequest.onsuccess = () => {
      const existing = existingRequest.result as StoredLesson | undefined;
      lessonStore.delete(key);
      if (existing?.audioAssetId) allRequest.onsuccess = () => {
        const stillUsed = (allRequest.result as StoredLesson[]).some(item => item.key !== key && item.audioAssetId === existing.audioAssetId);
        if (!stillUsed) audioStore.delete(existing.audioAssetId);
      };
    };
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error ?? new Error("Could not remove the downloaded lesson.")); };
  });
}

export function lessonNarrationPath(courseId: string, lesson: CourseLesson, language: AudioLanguage) {
  return `/academy/audio/${encodeURIComponent(courseId)}/${lesson.index + 1}.${language}.mp3`;
}

export function lessonNarrationPaths(courseId: string, lesson: CourseLesson, language: AudioLanguage) {
  return [lessonNarrationPath(courseId, lesson, language), `/academy/audio/demo-${language}.mp3`];
}

export function lessonNarrationText(lesson: CourseLesson, language: AudioLanguage) {
  const read = (value: { en: string; my: string }) => value[language];
  return [
    language === "my" ? lesson.titleMy : lesson.title,
    language === "my" ? "သင်ယူမှုရည်ရွယ်ချက်များ" : "Learning objectives",
    ...lesson.objectives.map(read),
    language === "my" ? "သင်ခန်းစာမိတ်ဆက်" : "Introduction", read(lesson.introduction),
    language === "my" ? "အသေးစိတ်ရှင်းလင်းချက်" : "Detailed explanation", ...lesson.explanation.map(read),
    language === "my" ? "လက်တွေ့လုပ်ဆောင်ရန် အဆင့်များ" : "Practical steps",
    ...lesson.steps.flatMap((step) => [read(step.title), read(step.detail)]),
    language === "my" ? "လက်တွေ့ဥပမာ" : "Example", read(lesson.example),
    language === "my" ? "အရေးကြီးသောအချက်များ" : "Important tips", ...lesson.tips.map(read),
    language === "my" ? "ကိုယ်တိုင်လေ့ကျင့်ကြည့်ပါ" : "Practice", read(lesson.practice),
    language === "my" ? "သင်ခန်းစာအနှစ်ချုပ်" : "Key takeaways", ...lesson.takeaways.map(read),
  ].join("\n\n");
}
