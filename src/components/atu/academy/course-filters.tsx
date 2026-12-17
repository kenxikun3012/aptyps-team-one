import { Search, X } from "lucide-react";
import { categories } from "./course-data";
import type { CourseCategory } from "./academy-types";
import styles from "./academy.module.css";

const myCategories: Record<string, string> = { All: "အားလုံး", "Digital Marketing": "ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်ရေး", Entrepreneurship: "စီးပွားရေးစွန့်ဦးတီထွင်မှု", Finance: "ငွေကြေး", Leadership: "ခေါင်းဆောင်မှု", Design: "ဒီဇိုင်း", "Digital Safety": "ဒစ်ဂျစ်တယ်လုံခြုံရေး" };

export function CourseFilters({ myanmar, query, setQuery, category, setCategory }: { myanmar: boolean; query: string; setQuery: (value: string) => void; category: "All" | CourseCategory; setCategory: (value: "All" | CourseCategory) => void }) {
  return <div className={styles.filters}>
    <label className={styles.courseSearch}><Search size={19} /><span className={styles.srOnly}>{myanmar ? "သင်တန်းများ ရှာဖွေရန်" : "Search courses"}</span>
      <input value={query} onChange={event => setQuery(event.target.value)} placeholder={myanmar ? "သင်တန်းများ ရှာဖွေရန်..." : "Search courses..."} />
      {query && <button type="button" aria-label={myanmar ? "ရှာဖွေမှုရှင်းရန်" : "Clear search"} onClick={() => setQuery("")}><X size={17} /></button>}
    </label>
    <div className={styles.categoryChips} aria-label={myanmar ? "အမျိုးအစားအလိုက် စစ်ထုတ်ရန်" : "Filter by category"}>
      {categories.map(item => <button key={item} type="button" aria-pressed={category === item} className={category === item ? styles.chipActive : styles.chip} onClick={() => setCategory(item)}>{myanmar ? myCategories[item] : item}</button>)}
    </div>
  </div>;
}
