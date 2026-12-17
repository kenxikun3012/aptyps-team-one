"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { burmese } from "./atu/copy";
import { useLanguage } from "./atu/shared";

export function ShareActions({ title, code }: { title: string; code?: string }) {
  const t = useLanguage();
  const my = t === burmese;
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [error, setError] = useState("");
  async function copy(value: string, kind: "link" | "code") {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const input = document.createElement("textarea");
        input.value = value;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        if (!document.execCommand("copy")) throw new Error("Copy unavailable");
        input.remove();
      }
      setError("");
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setError(my ? "ကူးယူ၍မရပါ။" : "Unable to copy. Please copy the link manually.");
    }
  }
  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: code ? `${title}\nRoom code: ${code}` : title, url });
        return;
      } catch (shareError) {
        if (shareError instanceof DOMException && shareError.name === "AbortError") return;
      }
    }
    await copy(url, "link");
  }
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share options">
      <button
        type="button"
        onClick={() => void share()}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--field)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]"
      >
        <Share2 size={14} />
        {my ? "မျှဝေရန်" : "Share"}
      </button>
      <button
        type="button"
        onClick={() => void copy(window.location.href, "link")}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--field)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]"
      >
        {copied === "link" ? <Check size={14} /> : <Copy size={14} />}
        {copied === "link" ? (my ? "ကူးယူပြီး" : "Copied") : (my ? "လင့်ခ်ကူးရန်" : "Copy link")}
      </button>
      {code && (
        <button
          type="button"
          onClick={() => void copy(code, "code")}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--field)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]"
        >
          {copied === "code" ? <Check size={14} /> : <Copy size={14} />}
          {copied === "code" ? (my ? "ကုဒ်ကူးပြီး" : "Code copied") : (my ? "ကုဒ်ကူးရန်" : "Copy code")}
        </button>
      )}
      {error && (
        <span role="status" className="text-xs text-[var(--alert)]">
          {error}
        </span>
      )}
    </div>
  );
}
