"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Globe, ImagePlus, LockKeyhole, Mic2, ShieldCheck, Sparkles, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";
import { uploadCommunityCover } from "@/lib/community-cover-upload";

const roomCategories = [
  { id: "community", en: "Community", my: "အသိုင်းအဝိုင်း" },
  { id: "career", en: "Career", my: "အလုပ်အကိုင်" },
  { id: "business", en: "Business", my: "စီးပွားရေး" },
  { id: "language", en: "Language", my: "ဘာသာစကား" },
  { id: "qa", en: "Q&A", my: "အမေးအဖြေ" },
  { id: "casual", en: "Casual", my: "စကားစမြည်" },
];

const topicTemplates = [
  {
    enTitle: "Career stories over coffee",
    myTitle: "ကော်ဖီသောက်ရင်း အလုပ်အကိုင်အတွေ့အကြုံ မျှဝေမယ်",
    enDesc: "Share your journey, ask questions, and encourage fellow learners.",
    myDesc: "လုပ်ငန်းခွင်အတွေ့အကြုံများ မျှဝေပြီး အချင်းချင်း အားပေးဆွေးနွေးကြပါစို့။",
    category: "career",
  },
  {
    enTitle: "Language exchange lounge",
    myTitle: "အင်္ဂလိပ် - မြန်မာ စကားပြော လေ့ကျင့်ခန်း",
    enDesc: "Practice speaking gently in English and Burmese — beginners welcome!",
    myDesc: "အင်္ဂလိပ်နှင့် မြန်မာ စကားပြောကို စိတ်အေးလက်အေး လေ့ကျင့်နိုင်ပါသည်။",
    category: "language",
  },
  {
    enTitle: "Small business Q&A",
    myTitle: "ကိုယ်ပိုင်လုပ်ငန်း အမေးအဖြေ စကားဝိုင်း",
    enDesc: "Talk marketing, pricing, and customer ideas with women entrepreneurs.",
    myDesc: "ဈေးကွက်ရှာဖွေရေးနှင့် လုပ်ငန်းအကြံဉာဏ်များကို အတူတိုင်ပင်ကြပါမယ်။",
    category: "business",
  },
];

export function CreateVoiceRoom() {
  const router = useRouter();
  const t = useLanguage();
  const my = t === burmese;
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("community");
  const [isPrivate, setIsPrivate] = useState(false);
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const copy = my
    ? {
        back: "အသံခန်းများသို့ ပြန်ရန်",
        title: "တိုက်ရိုက်အသံခန်း ဖွင့်ရန်",
        lede: "Clubhouse နှင့် HelloTalk ကဲ့သို့ စိတ်ဝင်စားဖွယ် စကားဝိုင်းတစ်ခုကို စတင်လိုက်ပါ။",
        formTitle: "အခန်းအတွက် ခေါင်းစဉ်ရွေးချယ်ပါ",
        formDesc: "အမြန်နမူနာများထဲမှ ရွေးချယ်နိုင်သလို ကိုယ်ပိုင်ခေါင်းစဉ်လည်း ရေးသားနိုင်ပါသည်။",
        quickIdeas: "အမြန်ရွေးချယ်ရန် ခေါင်းစဉ်များ",
        roomName: "အခန်းအမည်",
        namePlaceholder: "ဥပမာ - ကော်ဖီသောက်ရင်း စကားပြောကြမယ်",
        descLabel: "အကြောင်းအရာ ဖော်ပြချက်",
        descPlaceholder: "မည်သည့်အကြောင်းအရာကို ဆွေးနွေးကြမည်နည်း။",
        coverImage: "အခန်း Cover ပုံ",
        coverHint: "မထည့်လည်းရသည် · JPG, PNG, WebP, GIF (အများဆုံး 5MB)",
        removeImage: "ပုံဖယ်ရန်",
        categoryLabel: "အမျိုးအစား",
        limitLabel: "အများဆုံး ပါဝင်နိုင်သူဦးရေ",
        privacyLabel: "အခန်းအမျိုးအစား",
        publicTitle: "အများဝင်နိုင် (Open Room)",
        publicDesc: "လူတိုင်း ဝင်ရောက်နားထောင်ပြီး စကားပြောခွင့် တောင်းနိုင်သည်။",
        privateTitle: "သီးသန့်အခန်း (Private)",
        privateDesc: "ဖိတ်ကြားလင့်ခ်ရှိသူများသာ ဝင်ရောက်နိုင်သည်။",
        note: "အခန်းဖွင့်ပြီးသည်နှင့် စကားပြောခွင့်တောင်းသူများကို လက်ခံခြင်း၊ မိုက်ပိတ်ခြင်းတို့ကို စီမံနိုင်ပါသည်။",
        cancel: "မလုပ်တော့ပါ",
        starting: "စတင်နေပါသည်...",
        start: "အသံခန်း စတင်ရန်",
        failed: "အသံခန်း ဖန်တီး၍မရပါ။",
      }
    : {
        back: "Back to live rooms",
        title: "Start a live voice room",
        lede: "Open the mic for a welcoming Clubhouse-style conversation with your community.",
        formTitle: "Set the tone for your room",
        formDesc: "Pick a quick prompt or write your own topic so listeners know what to expect.",
        quickIdeas: "Quick room templates",
        roomName: "Room title",
        namePlaceholder: "Career stories over coffee",
        descLabel: "Topic description",
        descPlaceholder: "What are we talking about?",
        coverImage: "Room cover image",
        coverHint: "Optional · JPG, PNG, WebP, or GIF up to 5MB",
        removeImage: "Remove image",
        categoryLabel: "Category",
        limitLabel: "Participant limit",
        privacyLabel: "Room access",
        publicTitle: "Open Room",
        publicDesc: "Appears in the live hallway for anyone to drop in and listen.",
        privateTitle: "Private Room",
        privateDesc: "Only visible to you and people you invite directly.",
        note: "Once live, you can approve raised hands, invite listeners onto the stage, and manage mics.",
        cancel: "Cancel",
        starting: "Starting…",
        start: "Go live now",
        failed: "Unable to create room.",
      };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const coverImageKey = coverImage ? await uploadCommunityCover(coverImage, "room") : undefined;
      const response = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          category: category.trim() || "community",
          isPrivate,
          maxParticipants: Number(form.get("maxParticipants") || 100),
          coverImageKey,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? copy.failed);
      router.push(`/rooms/${data.room.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <FeatureShell active="rooms">
      <section className={styles.page}>
        <Link href="/rooms" className={styles.backButton}>
          <ArrowLeft size={16} />
          {copy.back}
        </Link>

        <div className={styles.intro}>
          <h1 lang={my ? "my" : "en"}>{copy.title}</h1>
          <p className={styles.lede} lang={my ? "my" : "en"}>
            {copy.lede}
          </p>
        </div>

        <form onSubmit={submit} className={styles.formCard}>
          {error && (
            <p role="alert" className={styles.alert}>
              {error}
            </p>
          )}

          <div className={styles.formHeader}>
            <div className="app-icon voice">
              <Mic2 size={24} />
            </div>
            <div>
              <h2>{copy.formTitle}</h2>
              <p className={styles.lede}>{copy.formDesc}</p>
            </div>
          </div>

          <div className={styles.field}>
            <span>
              <Sparkles size={13} style={{ display: "inline", marginRight: 5 }} />
              {copy.quickIdeas}
            </span>
            <div className={styles.presetRow}>
              {topicTemplates.map((tpl) => (
                <button
                  key={tpl.enTitle}
                  type="button"
                  className={styles.chip}
                  onClick={() => {
                    setName(my ? tpl.myTitle : tpl.enTitle);
                    setDescription(my ? tpl.myDesc : tpl.enDesc);
                    setCategory(tpl.category);
                  }}
                >
                  {my ? tpl.myTitle : tpl.enTitle}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.formFields}>
            <label className={styles.field}>
              {copy.roomName}
              <input
                name="name"
                required
                minLength={2}
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={copy.namePlaceholder}
              />
            </label>

            <label className={styles.field}>
              {copy.descLabel}
              <textarea
                name="description"
                maxLength={500}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.descPlaceholder}
              />
            </label>

            <div className={styles.field}>
              <span>{copy.coverImage}</span>
              <label className={styles.imageUpload}>
                <ImagePlus size={18} />
                <span>{coverImage?.name ?? copy.coverHint}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => setCoverImage(event.target.files?.[0] ?? null)}
                />
              </label>
              {coverImage && (
                <button type="button" className={styles.removeImage} onClick={() => setCoverImage(null)}>
                  <X size={14} />
                  {copy.removeImage}
                </button>
              )}
            </div>

            <div className={styles.split}>
              <div className={styles.field}>
                <span>{copy.categoryLabel}</span>
                <div className={styles.presetRow}>
                  {roomCategories.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={category.toLowerCase() === item.id ? styles.chipActive : styles.chip}
                      onClick={() => setCategory(item.id)}
                    >
                      {my ? item.my : item.en}
                    </button>
                  ))}
                </div>
                <input
                  name="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  maxLength={40}
                  required
                />
              </div>

              <label className={styles.field}>
                {copy.limitLabel}
                <input name="maxParticipants" type="number" min={2} max={1000} defaultValue={100} />
              </label>
            </div>

            <div className={styles.field}>
              <span>{copy.privacyLabel}</span>
              <div className={styles.radioGrid}>
                <button
                  type="button"
                  className={`${styles.radioCard} ${!isPrivate ? styles.radioCardActive : ""}`}
                  onClick={() => setIsPrivate(false)}
                >
                  <strong>
                    <Globe size={15} />
                    {copy.publicTitle}
                  </strong>
                  <small>{copy.publicDesc}</small>
                </button>
                <button
                  type="button"
                  className={`${styles.radioCard} ${isPrivate ? styles.radioCardActive : ""}`}
                  onClick={() => setIsPrivate(true)}
                >
                  <strong>
                    <LockKeyhole size={15} />
                    {copy.privateTitle}
                  </strong>
                  <small>{copy.privateDesc}</small>
                </button>
              </div>
            </div>

            <div className={styles.note}>
              <ShieldCheck size={18} />
              <span>{copy.note}</span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link href="/rooms" className={styles.secondaryCta}>
              <ArrowLeft size={16} />
              {copy.cancel}
            </Link>
            <button type="submit" disabled={loading || !name.trim()} className={styles.primaryCta}>
              {loading ? copy.starting : copy.start}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </section>
    </FeatureShell>
  );
}
