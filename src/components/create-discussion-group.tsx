"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Globe, ImagePlus, LockKeyhole, MessagesSquare, ShieldCheck, UserCheck, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";
import { FeatureShell } from "./atu/feature-shell";
import styles from "./community.module.css";
import { uploadCommunityCover } from "@/lib/community-cover-upload";

const categoryPresets = [
  { id: "general", en: "General", my: "အထွေထွေ" },
  { id: "career", en: "Career", my: "အလုပ်အကိုင်" },
  { id: "business", en: "Business", my: "စီးပွားရေး" },
  { id: "tech", en: "Tech & Design", my: "နည်းပညာနှင့် ဒီဇိုင်း" },
  { id: "wellness", en: "Wellness", my: "ကျန်းမာရေး" },
  { id: "study", en: "Study", my: "လေ့လာရေး" },
];

export function CreateDiscussionGroup() {
  const router = useRouter();
  const t = useLanguage();
  const my = t === burmese;
  const [category, setCategory] = useState("general");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [joinPolicy, setJoinPolicy] = useState<"open" | "approval" | "invite_only">("open");
  const [coverImage, setCoverImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const copy = my
    ? {
        back: "ဆွေးနွေးအဖွဲ့များသို့ ပြန်ရန်",
        title: "ဆွေးနွေးအဖွဲ့အသစ် ဖန်တီးရန်",
        lede: "စိတ်ဝင်စားမှုတူညီသူများ စုစည်းပြီး မေးမြန်းဆွေးနွေးနိုင်မည့် နေရာတစ်ခု တည်ဆောက်ပါ။",
        formTitle: "သင့်အဖွဲ့အတွက် အချက်အလက်များ ဖြည့်ပါ",
        formDesc: "ရှင်းလင်းသော အမည်နှင့် ဖော်ပြချက်က သင့်တော်သော အဖွဲ့ဝင်များကို ရှာဖွေတွေ့ရှိစေပါမည်။",
        name: "အဖွဲ့အမည်",
        namePlaceholder: "ဥပမာ - နည်းပညာလေ့လာနေသော အမျိုးသမီးများ",
        description: "အဖွဲ့အကြောင်း ဖော်ပြချက်",
        descPlaceholder: "ဤအဖွဲ့တွင် မည်သည့်အကြောင်းအရာများ ဆွေးနွေးကြမည်နည်း။",
        category: "အမျိုးအစား",
        visibility: "မြင်တွေ့နိုင်မှု",
        publicTitle: "အများမြင် (Public)",
        publicDesc: "အဖွဲ့စာရင်းတွင် လူတိုင်း ရှာဖွေတွေ့ရှိနိုင်သည်။",
        privateTitle: "သီးသန့် (Private)",
        privateDesc: "အဖွဲ့ဝင်များသာ မြင်တွေ့နိုင်သည်။",
        joinPolicy: "ပါဝင်ခွင့် စည်းမျဉ်း",
        openTitle: "လူတိုင်း ပါဝင်နိုင်",
        openDesc: "တစ်ချက်နှိပ်ရုံဖြင့် ချက်ချင်း စကားပြောနိုင်သည်။",
        approvalTitle: "ခွင့်ပြုချက်ဖြင့်",
        approvalDesc: "အဖွဲ့ရှင်မှ လက်ခံမှသာ ဝင်ရောက်နိုင်သည်။",
        inviteTitle: "ဖိတ်ကြားမှသာ",
        inviteDesc: "ဖိတ်ကြားထားသူများသာ ပါဝင်နိုင်သည်။",
        rules: "အဖွဲ့စည်းကမ်းချက်များ",
        coverImage: "အဖွဲ့ Cover ပုံ",
        coverHint: "မထည့်လည်းရသည် · JPG, PNG, WebP, GIF (အများဆုံး 5MB)",
        removeImage: "ပုံဖယ်ရန်",
        optional: "မထည့်လည်းရသည်",
        rulesPlaceholder: "ယဉ်ကျေးစွာ ဆွေးနွေးပါ၊ အကြောင်းအရာနှင့် ကိုက်ညီစွာ ပြောဆိုပါ...",
        note: "အဖွဲ့ဖန်တီးပြီးနောက်တွင်လည်း ဆက်တင်များကို အချိန်မရွေး ပြင်ဆင်နိုင်ပါသည်။",
        cancel: "မလုပ်တော့ပါ",
        creating: "ဖန်တီးနေပါသည်...",
        submit: "အဖွဲ့ဖန်တီးရန်",
        failed: "အဖွဲ့ဖန်တီး၍ မရပါ။",
      }
    : {
        back: "Back to discussion groups",
        title: "Create a discussion group",
        lede: "Bring together people with a shared interest in a welcoming space.",
        formTitle: "Give your group a home",
        formDesc: "A clear name and description help the right learners find your circle.",
        name: "Group name",
        namePlaceholder: "Women building with technology",
        description: "Description",
        descPlaceholder: "What will members talk about and learn together?",
        category: "Category",
        visibility: "Visibility",
        publicTitle: "Public",
        publicDesc: "Anyone can discover this group in the directory.",
        privateTitle: "Private",
        privateDesc: "Hidden from public search; only members can view.",
        joinPolicy: "How people join",
        openTitle: "Open to everyone",
        openDesc: "Anyone can join and start chatting right away.",
        approvalTitle: "Approval required",
        approvalDesc: "Members request to join and admins approve them.",
        inviteTitle: "Invite only",
        inviteDesc: "Restricted to invited participants.",
        rules: "Group rules",
        coverImage: "Group cover image",
        coverHint: "Optional · JPG, PNG, WebP, or GIF up to 5MB",
        removeImage: "Remove image",
        optional: "optional",
        rulesPlaceholder: "Be kind, stay on topic, and keep the space supportive…",
        note: "You can edit group details, rules, and member permissions anytime after creating.",
        cancel: "Cancel",
        creating: "Creating…",
        submit: "Create group",
        failed: "Unable to create group.",
      };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const coverImageKey = coverImage ? await uploadCommunityCover(coverImage, "group") : undefined;
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
          category: category.trim() || "general",
          visibility,
          joinPolicy,
          rules: form.get("rules"),
          coverImageKey,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? copy.failed);
      router.push(`/groups/${data.group.id}`);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <FeatureShell active="groups">
      <section className={styles.page}>
        <Link href="/groups" className={styles.backButton}>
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
            <div className="app-icon community">
              <MessagesSquare size={24} />
            </div>
            <div>
              <h2>{copy.formTitle}</h2>
              <p className={styles.lede}>{copy.formDesc}</p>
            </div>
          </div>

          <div className={styles.formFields}>
            <label className={styles.field}>
              {copy.name}
              <input name="name" required minLength={2} maxLength={80} placeholder={copy.namePlaceholder} />
            </label>

            <label className={styles.field}>
              {copy.description}
              <textarea name="description" maxLength={500} rows={3} placeholder={copy.descPlaceholder} />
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

            <div className={styles.field}>
              <span>{copy.category}</span>
              <div className={styles.presetRow}>
                {categoryPresets.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={category.toLowerCase() === preset.id ? styles.chipActive : styles.chip}
                    onClick={() => setCategory(preset.id)}
                  >
                    {my ? preset.my : preset.en}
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

            <div className={styles.field}>
              <span>{copy.visibility}</span>
              <div className={styles.radioGrid}>
                <button
                  type="button"
                  className={`${styles.radioCard} ${visibility === "public" ? styles.radioCardActive : ""}`}
                  onClick={() => setVisibility("public")}
                >
                  <strong>
                    <Globe size={15} />
                    {copy.publicTitle}
                  </strong>
                  <small>{copy.publicDesc}</small>
                </button>
                <button
                  type="button"
                  className={`${styles.radioCard} ${visibility === "private" ? styles.radioCardActive : ""}`}
                  onClick={() => setVisibility("private")}
                >
                  <strong>
                    <LockKeyhole size={15} />
                    {copy.privateTitle}
                  </strong>
                  <small>{copy.privateDesc}</small>
                </button>
              </div>
            </div>

            <div className={styles.field}>
              <span>{copy.joinPolicy}</span>
              <div className={styles.radioGrid}>
                <button
                  type="button"
                  className={`${styles.radioCard} ${joinPolicy === "open" ? styles.radioCardActive : ""}`}
                  onClick={() => setJoinPolicy("open")}
                >
                  <strong>
                    <MessagesSquare size={15} />
                    {copy.openTitle}
                  </strong>
                  <small>{copy.openDesc}</small>
                </button>
                <button
                  type="button"
                  className={`${styles.radioCard} ${joinPolicy === "approval" ? styles.radioCardActive : ""}`}
                  onClick={() => setJoinPolicy("approval")}
                >
                  <strong>
                    <UserCheck size={15} />
                    {copy.approvalTitle}
                  </strong>
                  <small>{copy.approvalDesc}</small>
                </button>
                <button
                  type="button"
                  className={`${styles.radioCard} ${joinPolicy === "invite_only" ? styles.radioCardActive : ""}`}
                  onClick={() => setJoinPolicy("invite_only")}
                >
                  <strong>
                    <LockKeyhole size={15} />
                    {copy.inviteTitle}
                  </strong>
                  <small>{copy.inviteDesc}</small>
                </button>
              </div>
            </div>

            <label className={styles.field}>
              <span>
                {copy.rules}
                <span className={styles.optional}>{copy.optional}</span>
              </span>
              <textarea name="rules" maxLength={2000} rows={3} placeholder={copy.rulesPlaceholder} />
            </label>

            <div className={styles.note}>
              <ShieldCheck size={18} />
              <span>{copy.note}</span>
            </div>
          </div>

          <div className={styles.actions}>
            <Link href="/groups" className={styles.secondaryCta}>
              <ArrowLeft size={16} />
              {copy.cancel}
            </Link>
            <button type="submit" disabled={loading} className={styles.primaryCta}>
              {loading ? copy.creating : copy.submit}
              <ArrowRight size={17} />
            </button>
          </div>
        </form>
      </section>
    </FeatureShell>
  );
}
