"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { BookOpenText, Heart, MessageCircle, Send, X } from "lucide-react";
import { burmese } from "./copy";
import { useLanguage } from "./shared";

type StoryComment = { id: string; name: string; nameMy: string; body: string; bodyMy: string };
type Story = {
  id: string;
  title: string;
  titleMy: string;
  name: string;
  profession: string;
  professionMy: string;
  city: string;
  cityMy: string;
  image: string;
  summary: string;
  summaryMy: string;
  background: string;
  backgroundMy: string;
  challenge: string;
  challengeMy: string;
  overcame: string;
  overcameMy: string;
  achievement: string;
  achievementMy: string;
  quote: string;
  quoteMy: string;
  likes: number;
  comments: StoryComment[];
};

const stories: Story[] = [
  {
    id: "ei-thandar", title: "A Mother Who Built Her Own Future", titleMy: "ကိုယ်ပိုင်အနာဂတ်ကို တည်ဆောက်ခဲ့သော မိခင်တစ်ဦး", name: "Ei Thandar", profession: "Entrepreneur", professionMy: "စွန့်ဦးတီထွင်သူ", city: "Yangon", cityMy: "ရန်ကုန်", image: "/community/stories/ei-thandar.jpg",
    summary: "After becoming a single mother, Ei Thandar began selling handmade snacks from her kitchen. Free digital marketing lessons helped her reach new customers, and today her growing food business employs three women.", summaryMy: "တစ်ဦးတည်းသောမိခင်ဖြစ်လာပြီးနောက် Ei Thandar သည် မီးဖိုချောင်လေးမှ လက်လုပ်မုန့်များ စတင်ရောင်းချခဲ့သည်။ အခမဲ့ ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်ရေးသင်ခန်းစာများမှတစ်ဆင့် ဖောက်သည်သစ်များ ရရှိလာပြီး ယနေ့တွင် သူမ၏အစားအသောက်လုပ်ငန်းက အမျိုးသမီးသုံးဦးကို အလုပ်ပေးထားသည်။",
    background: "After becoming a single mother, Ei Thandar wanted to build a secure future for her children. She began with handmade snacks prepared in her small kitchen.", backgroundMy: "တစ်ဦးတည်းသောမိခင်ဖြစ်လာပြီးနောက် Ei Thandar သည် သားသမီးများအတွက် လုံခြုံသောအနာဂတ်တစ်ခု တည်ဆောက်လိုခဲ့သည်။ မီးဖိုချောင်လေးတွင် ကိုယ်တိုင်ပြုလုပ်သော မုန့်များဖြင့် စတင်ခဲ့သည်။",
    challenge: "Her savings were limited, and some days she sold almost nothing. Reaching customers beyond her neighborhood felt difficult.", challengeMy: "စုဆောင်းငွေနည်းပါးပြီး အချို့ရက်များတွင် မုန့်များ မရောင်းရသလောက် ဖြစ်ခဲ့သည်။ ရပ်ကွက်ပြင်ပရှိ ဖောက်သည်များထံ ရောက်ရှိရန်လည်း ခက်ခဲခဲ့သည်။",
    overcame: "At night, after her children went to sleep, she studied digital marketing with free online lessons. She started sharing clear photos of her snacks and responding to customers online.", overcameMy: "ညဘက် သားသမီးများ အိပ်ပျော်ပြီးနောက် အခမဲ့အွန်လိုင်းသင်ခန်းစာများဖြင့် ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်ရေးကို လေ့လာခဲ့သည်။ မုန့်များ၏ ဓာတ်ပုံကောင်းများ မျှဝေပြီး အွန်လိုင်းမှ ဖောက်သည်များကို ပြန်လည်ဖြေကြားခဲ့သည်။",
    achievement: "Her customer base grew into a successful food business. She now employs three women who are facing similar financial difficulties.", achievementMy: "ဖောက်သည်များ တိုးလာပြီး အောင်မြင်သော အစားအသောက်လုပ်ငန်းတစ်ခု ဖြစ်လာခဲ့သည်။ ယခုအခါ သူမက အလားတူ ငွေကြေးအခက်အခဲ ကြုံနေရသော အမျိုးသမီးသုံးဦးကို အလုပ်ပေးထားသည်။",
    quote: "I wanted my children to see that starting over is possible.", quoteMy: "ပြန်လည်စတင်နိုင်တယ်ဆိုတာကို သားသမီးတွေ မြင်စေချင်ခဲ့တယ်။", likes: 42,
    comments: [
      { id: "ei-comment-1", name: "May Thu", nameMy: "မေသူ", body: "Your determination is inspiring. Thank you for sharing your journey!", bodyMy: "သင့်ရဲ့ကြိုးစားမှုက အားကျစရာပါ။ ခရီးစဉ်ကို မျှဝေပေးလို့ ကျေးဇူးပါ။" },
      { id: "ei-comment-2", name: "Hnin Pwint", nameMy: "နှင်းပွင့်", body: "A beautiful reminder that small beginnings can grow.", bodyMy: "သေးငယ်တဲ့အစကနေ တိုးတက်လာနိုင်တယ်ဆိုတဲ့ လှပတဲ့သတိပေးချက်ပါ။" },
    ],
  },
  {
    id: "thiri-zaw", title: "From Fear to a Career in Technology", titleMy: "ကြောက်ရွံ့မှုမှ နည်းပညာအလုပ်အကိုင်သို့", name: "Thiri Zaw", profession: "Software Developer", professionMy: "ဆော့ဖ်ဝဲရေးသားသူ", city: "Mandalay", cityMy: "မန္တလေး", image: "/community/stories/thiri-zaw.jpg",
    summary: "Without a laptop of her own, Thiri Zaw borrowed computers and taught herself programming. After internship rejections, she kept building websites and asking for advice. She now works as a developer and hosts free coding sessions for young women.", summaryMy: "ကိုယ်ပိုင်လက်ပ်တော့မရှိသဖြင့် Thiri Zaw ကွန်ပျူတာများကို ငှားရမ်းအသုံးပြုပြီး ပရိုဂရမ်ရေးသားနည်းကို ကိုယ်တိုင်လေ့လာခဲ့သည်။ အလုပ်သင်လျှောက်လွှာများ ပယ်ချခံရသော်လည်း ဝဘ်ဆိုက်များ ဆက်လက်တည်ဆောက်ပြီး အကြံဉာဏ်များ တောင်းခံခဲ့သည်။ ယခု သူမသည် ဆော့ဖ်ဝဲရေးသားသူအဖြစ် လုပ်ကိုင်ကာ အမျိုးသမီးငယ်များအတွက် အခမဲ့ coding သင်တန်းများ ပြုလုပ်ပေးနေသည်။",
    background: "Thiri Zaw dreamed of becoming a software developer, even though she did not own a laptop. She borrowed computers whenever she could and spent her time learning programming.", backgroundMy: "Thiri Zaw သည် ဆော့ဖ်ဝဲရေးသားသူဖြစ်ရန် အိပ်မက်ရှိခဲ့သော်လည်း ကိုယ်ပိုင်လက်ပ်တော့ မရှိခဲ့ပါ။ အခွင့်အရေးရတိုင်း ကွန်ပျူတာငှားသုံးပြီး ပရိုဂရမ်ရေးသားနည်းကို လေ့လာခဲ့သည်။",
    challenge: "She faced several internship rejections and sometimes doubted her abilities. Limited access to a computer made regular practice harder.", challengeMy: "အလုပ်သင်လျှောက်လွှာများ အကြိမ်ကြိမ် ပယ်ချခံရပြီး တစ်ခါတစ်ရံ မိမိစွမ်းရည်ကို သံသယဝင်ခဲ့သည်။ ကွန်ပျူတာအသုံးပြုခွင့် ကန့်သတ်မှုကြောင့် ပုံမှန်လေ့ကျင့်ရန် ခက်ခဲခဲ့သည်။",
    overcame: "She kept building small websites, practiced whenever she could borrow a computer, and asked experienced developers for practical advice.", overcameMy: "ကွန်ပျူတာငှားသုံးနိုင်သည့်အချိန်တိုင်း လေ့ကျင့်ပြီး ဝဘ်ဆိုက်အသေးစားများ ဆက်လက်တည်ဆောက်ခဲ့သည်။ အတွေ့အကြုံရှိသော developer များထံမှ လက်တွေ့အကြံဉာဏ်များလည်း တောင်းခဲ့သည်။",
    achievement: "Thiri earned her first junior developer position. She now organizes free coding sessions for young women who want to enter technology.", achievementMy: "Thiri သည် ပထမဆုံး junior developer အလုပ်ကို ရရှိခဲ့သည်။ ယခု နည်းပညာနယ်ပယ်သို့ ဝင်ရောက်လိုသော အမျိုးသမီးငယ်များအတွက် အခမဲ့ coding သင်တန်းများ စီစဉ်ပေးနေသည်။",
    quote: "My circumstances could slow me down, but they could not decide my future.", quoteMy: "အခြေအနေတွေက ကျွန်မကို နှေးကွေးစေနိုင်ပေမယ့် အနာဂတ်ကိုတော့ ဆုံးဖြတ်ပေးလို့ မရပါဘူး။", likes: 57,
    comments: [
      { id: "thiri-comment-1", name: "Ei Thandar", nameMy: "အိသန္တာ", body: "You turned every rejection into another step forward.", bodyMy: "ပယ်ချခံရမှုတိုင်းကို ရှေ့တစ်လှမ်းတိုးဖို့ အခွင့်အရေးအဖြစ် ပြောင်းလဲနိုင်ခဲ့တယ်။" },
      { id: "thiri-comment-2", name: "Phyu Sin", nameMy: "ဖြူစင်", body: "Those coding sessions will open doors for so many girls.", bodyMy: "coding သင်တန်းတွေက မိန်းကလေးများစွာအတွက် အခွင့်အရေးသစ်တွေ ဖွင့်ပေးမှာပါ။" },
    ],
  },
  {
    id: "phyu-sin", title: "The Woman Who Gave Her Community a Voice", titleMy: "အသိုင်းအဝိုင်းကို အသံပေးခဲ့သော အမျိုးသမီး", name: "Phyu Sin", profession: "Community Leader", professionMy: "လူမှုအသိုင်းအဝိုင်းခေါင်းဆောင်", city: "Bago", cityMy: "ပဲခူး", image: "/community/stories/phyu-sin.jpg",
    summary: "Phyu Sin saw that young women around her had few chances to build leadership skills. She began a small group with five women, and their shared practice has grown into a network supporting future community leaders.", summaryMy: "Phyu Sin သည် သူမ၏အသိုင်းအဝိုင်းမှ အမျိုးသမီးငယ်များအတွက် ခေါင်းဆောင်မှုစွမ်းရည် တိုးတက်စေရန် အခွင့်အရေးနည်းပါးသည်ကို သတိပြုမိခဲ့သည်။ အမျိုးသမီးငါးဦးဖြင့် အဖွဲ့ငယ်တစ်ခု စတင်ခဲ့ပြီး ယခုအခါ အနာဂတ်လူမှုခေါင်းဆောင်များကို ပံ့ပိုးပေးသော ကွန်ရက်တစ်ခုအဖြစ် ကြီးထွားလာခဲ့သည်။",
    background: "Phyu Sin noticed that many young women in her community had limited opportunities to develop leadership skills. She wanted to create a welcoming place where they could practice together.", backgroundMy: "Phyu Sin သည် သူမ၏အသိုင်းအဝိုင်းမှ အမျိုးသမီးငယ်များ ခေါင်းဆောင်မှုစွမ်းရည် ဖွံ့ဖြိုးရန် အခွင့်အရေးနည်းပါးသည်ကို သတိပြုမိခဲ့သည်။ အတူတကွ လေ့ကျင့်နိုင်သော နေရာလေးတစ်ခု ဖန်တီးလိုခဲ့သည်။",
    challenge: "When she proposed a women’s leadership group, some people dismissed the idea. She had only a small room and a handful of people ready to join.", challengeMy: "အမျိုးသမီးခေါင်းဆောင်မှုအဖွဲ့ ဖွဲ့ရန် အကြံပြုသည့်အခါ အချို့က အရေးမထားခဲ့ကြပါ။ အစပိုင်းတွင် အခန်းငယ်တစ်ခန်းနှင့် ပါဝင်လိုသူအနည်းငယ်သာ ရှိခဲ့သည်။",
    overcame: "She began with five women meeting in a small room. They shared experiences, practiced public speaking and planned practical community projects together.", overcameMy: "အမျိုးသမီးငါးဦးဖြင့် အခန်းငယ်တစ်ခုတွင် စတင်တွေ့ဆုံခဲ့သည်။ အတွေ့အကြုံများ မျှဝေခြင်း၊ လူရှေ့စကားပြောလေ့ကျင့်ခြင်းနှင့် လူမှုစီမံကိန်းများ စီစဉ်ခြင်းတို့ကို အတူလုပ်ဆောင်ခဲ့ကြသည်။",
    achievement: "The group grew into a network that organizes learning sessions and supports women who want to become community leaders.", achievementMy: "အဖွဲ့သည် သင်ယူရေးအစီအစဉ်များ စီစဉ်ပြီး လူမှုခေါင်းဆောင်ဖြစ်လိုသော အမျိုးသမီးများကို ပံ့ပိုးပေးသည့် ကွန်ရက်တစ်ခုအဖြစ် ကြီးထွားလာခဲ့သည်။",
    quote: "When one woman finds her voice, she can help others find theirs.", quoteMy: "အမျိုးသမီးတစ်ဦးက မိမိအသံကို ရှာတွေ့တဲ့အခါ အခြားသူတွေကိုလည်း ရှာတွေ့အောင် ကူညီပေးနိုင်တယ်။", likes: 39,
    comments: [
      { id: "phyu-comment-1", name: "Thiri Zaw", nameMy: "သီရိဇော်", body: "Five people can be the start of something powerful.", bodyMy: "လူငါးဦးက အားကောင်းတဲ့အရာတစ်ခုရဲ့ အစ ဖြစ်နိုင်ပါတယ်။" },
      { id: "phyu-comment-2", name: "Yoon Wadi", nameMy: "ယွန်းဝတီ", body: "Thank you for making room for other women to grow.", bodyMy: "အခြားအမျိုးသမီးတွေ တိုးတက်ဖို့ နေရာဖန်တီးပေးတဲ့အတွက် ကျေးဇူးပါ။" },
    ],
  },
  {
    id: "yoon-wadi", title: "Rebuilding After Losing Everything", titleMy: "အရာအားလုံးဆုံးရှုံးပြီးနောက် ပြန်လည်တည်ဆောက်ခြင်း", name: "Yoon Wadi", profession: "Small Business Mentor", professionMy: "အသေးစားလုပ်ငန်း လမ်းညွှန်သူ", city: "Taunggyi", cityMy: "တောင်ကြီး", image: "/community/stories/yoon-wadi.jpg",
    summary: "After a fire destroyed her tailoring shop, Yoon Wadi lost her equipment, savings and months of work. She began teaching sewing from home, rebuilt her business with community support, and now mentors women seeking income through tailoring.", summaryMy: "မီးလောင်မှုကြောင့် အပ်ချုပ်ဆိုင် ပျက်စီးသွားပြီးနောက် Yoon Wadi သည် ပစ္စည်းကိရိယာများ၊ စုဆောင်းငွေနှင့် လပေါင်းများစွာ ကြိုးစားထားမှုများ ဆုံးရှုံးခဲ့သည်။ အိမ်မှ အပ်ချုပ်သင်တန်း စတင်ပေးခဲ့ရာမှ လုပ်ငန်းပြန်လည်တည်ဆောက်နိုင်ခဲ့ပြီး ယခုအခါ အပ်ချုပ်ခြင်းဖြင့် ဝင်ငွေရလိုသော အမျိုးသမီးများကို လမ်းညွှန်ပေးနေသည်။",
    background: "Yoon Wadi had built a small tailoring shop through months of hard work. It was the center of her livelihood and a place where customers knew her craft.", backgroundMy: "Yoon Wadi သည် လပေါင်းများစွာ ကြိုးစားပြီး အသေးစားအပ်ချုပ်ဆိုင်တစ်ခု တည်ဆောက်ထားခဲ့သည်။ ထိုဆိုင်သည် သူမ၏အသက်မွေးဝမ်းကျောင်းအတွက် အရေးကြီးသည့်နေရာဖြစ်ပြီး ဖောက်သည်များက သူမ၏လက်ရာကို သိရှိကြသည်။",
    challenge: "A fire destroyed the shop, including her equipment, savings and months of work. She could not afford to rent another shop.", challengeMy: "မီးလောင်မှုကြောင့် အပ်ချုပ်ပစ္စည်းများ၊ စုဆောင်းငွေနှင့် လပေါင်းများစွာ ကြိုးစားထားမှုများ ပျက်စီးဆုံးရှုံးခဲ့သည်။ ဆိုင်အသစ်ငှားရန်လည်း ငွေကြေးမတတ်နိုင်ခဲ့ပါ။",
    overcame: "She began teaching sewing from home. Former customers supported her by ordering clothes and recommending her services to others.", overcameMy: "အိမ်မှနေ၍ အပ်ချုပ်သင်တန်း စတင်ပေးခဲ့သည်။ ယခင်ဖောက်သည်များက အဝတ်အစားများ မှာယူခြင်းနှင့် သူမ၏ဝန်ဆောင်မှုကို အခြားသူများထံ ညွှန်းပေးခြင်းဖြင့် ကူညီခဲ့ကြသည်။",
    achievement: "With time, she rebuilt her business. She now mentors women who want to earn their own income through tailoring.", achievementMy: "အချိန်ကြာလာသည်နှင့်အမျှ လုပ်ငန်းကို ပြန်လည်တည်ဆောက်နိုင်ခဲ့သည်။ ယခု အပ်ချုပ်ခြင်းဖြင့် ကိုယ်ပိုင်ဝင်ငွေရလိုသော အမျိုးသမီးများကို လမ်းညွှန်ပေးနေသည်။",
    quote: "Rebuilding taught me that my skills were something I could carry forward.", quoteMy: "ကျွန်မရဲ့ကျွမ်းကျင်မှုတွေကို ရှေ့ဆက်ယူသွားနိုင်တယ်ဆိုတာ ပြန်လည်တည်ဆောက်ခြင်းက သင်ပေးခဲ့တယ်။", likes: 46,
    comments: [
      { id: "yoon-comment-1", name: "Ei Thandar", nameMy: "အိသန္တာ", body: "Your skills and community helped you begin again. Powerful story.", bodyMy: "သင့်ကျွမ်းကျင်မှုနဲ့ အသိုင်းအဝိုင်းက ပြန်စတင်နိုင်ဖို့ ကူညီခဲ့တယ်။ အားတက်စရာပါ။" },
      { id: "yoon-comment-2", name: "Phyu Sin", nameMy: "ဖြူစင်", body: "The support you give other women will keep growing.", bodyMy: "အခြားအမျိုးသမီးတွေကို ပေးတဲ့သင့်ရဲ့ပံ့ပိုးမှုက ဆက်လက်ကြီးထွားနေမှာပါ။" },
    ],
  },
];

export default function SuccessStories() {
  const language = useLanguage();
  const my = language === burmese;
  const [selected, setSelected] = useState<Story | null>(null);

  return (
    <section className="success-stories" aria-labelledby="success-stories-title">
      <div className="success-stories-heading">
        <p id="success-stories-title">{my ? "မြန်မာနိုင်ငံတစ်ဝန်းမှ အမျိုးသမီးများ၏ ကြိုးစားမှု၊ သင်ယူမှုနှင့် ရှေ့ဆက်မှုများကို ဖတ်ရှုပါ။" : "Read about women across Myanmar and their efforts, learning and progress."}</p>
      </div>
      <div className="success-stories-grid">
        {stories.map((story) => <StoryCard key={story.id} story={story} my={my} onRead={() => setSelected(story)} />)}
      </div>
      {selected && <StoryDialog story={selected} my={my} onClose={() => setSelected(null)} />}
    </section>
  );
}

function StoryCard({ story, my, onRead }: { story: Story; my: boolean; onRead: () => void }) {
  const [liked, setLiked] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState(story.comments);
  const [draft, setDraft] = useState("");

  function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setComments((current) => [...current, { id: `${story.id}-${Date.now()}`, name: my ? "သင်" : "You", nameMy: "သင်", body, bodyMy: body }]);
    setDraft("");
  }

  return (
    <article className="success-story-card">
      <div className={`success-story-image success-story-image-${story.id}`}><Image src={story.image} alt={my ? `${story.name} ၏ ဇာတ်လမ်းဓာတ်ပုံ` : `Portrait for the fictional story of ${story.name}`} fill sizes="(max-width: 680px) 90vw, (max-width: 1100px) 44vw, 320px" /></div>
      <div className="success-story-card-content">
        <span className="success-story-fiction">{my ? "စိတ်ကူးယဉ် နမူနာ" : "FICTIONAL DEMO"}</span>
        <h3>{my ? story.titleMy : story.title}</h3>
        <p className="success-story-person"><strong>{story.name}</strong><span>{my ? story.professionMy : story.profession}</span><span>{my ? story.cityMy : story.city}</span></p>
        <p className="success-story-summary">{my ? story.summaryMy : story.summary}</p>
        <button type="button" className="success-story-read" onClick={onRead}><BookOpenText size={17} />{my ? "ဇာတ်လမ်းအပြည့် ဖတ်ရန်" : "Read Story"}</button>
        <div className="success-story-actions">
          <button type="button" className={liked ? "success-story-liked" : ""} aria-pressed={liked} onClick={() => setLiked((value) => !value)}><Heart size={17} fill={liked ? "currentColor" : "none"} />{story.likes + (liked ? 1 : 0)} {my ? "နှစ်သက်မှု" : "likes"}</button>
          <button type="button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen((value) => !value)}><MessageCircle size={17} />{comments.length} {my ? "မှတ်ချက်" : "comments"}</button>
        </div>
        {commentsOpen && <div className="success-story-comments">
          {comments.map((comment) => <div className="success-story-comment" key={comment.id}><strong>{my ? comment.nameMy : comment.name}</strong><p>{my ? comment.bodyMy : comment.body}</p></div>)}
          <form onSubmit={addComment}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={my ? "မှတ်ချက်ရေးပါ..." : "Write a comment..."} aria-label={my ? "မှတ်ချက်ရေးပါ" : "Write a comment"} /><button type="submit" disabled={!draft.trim()} aria-label={my ? "မှတ်ချက်ပို့ရန်" : "Send comment"}><Send size={16} /></button></form>
        </div>}
      </div>
    </article>
  );
}

function StoryDialog({ story, my, onClose }: { story: Story; my: boolean; onClose: () => void }) {
  return (
    <div className="success-story-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <article className="success-story-dialog" role="dialog" aria-modal="true" aria-labelledby="success-story-dialog-title">
        <button type="button" className="success-story-close" aria-label={my ? "ပိတ်ရန်" : "Close story"} onClick={onClose}><X size={19} /></button>
        <div className="success-story-dialog-image"><Image src={story.image} alt={my ? `${story.name} ၏ ဇာတ်လမ်းဓာတ်ပုံ` : `Portrait for the fictional story of ${story.name}`} fill sizes="(max-width: 720px) 92vw, 360px" /></div>
        <div className="success-story-dialog-content">
          <span className="success-story-fiction">{my ? "စိတ်ကူးယဉ် နမူနာဇာတ်လမ်း" : "FICTIONAL DEMO STORY"}</span>
          <h2 id="success-story-dialog-title">{my ? story.titleMy : story.title}</h2>
          <p className="success-story-person"><strong>{story.name}</strong><span>{my ? story.professionMy : story.profession}</span><span>{my ? story.cityMy : story.city}</span></p>
          <section><h3>{my ? "နောက်ခံအကြောင်း" : "Background"}</h3><p>{my ? story.backgroundMy : story.background}</p></section>
          <section><h3>{my ? "ကြုံတွေ့ခဲ့ရသော စိန်ခေါ်မှုများ" : "Challenges"}</h3><p>{my ? story.challengeMy : story.challenge}</p></section>
          <section><h3>{my ? "ကျော်လွှားခဲ့ပုံ" : "How she overcame them"}</h3><p>{my ? story.overcameMy : story.overcame}</p></section>
          <section><h3>{my ? "အောင်မြင်မှုများ" : "Achievements"}</h3><p>{my ? story.achievementMy : story.achievement}</p></section>
          <blockquote>“{my ? story.quoteMy : story.quote}”</blockquote>
        </div>
      </article>
    </div>
  );
}
