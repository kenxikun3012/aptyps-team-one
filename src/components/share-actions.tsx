"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export function ShareActions({ title, code }: { title: string; code?: string }) {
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
      setError("Unable to copy. Please copy the link manually.");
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
  return <div className="flex flex-wrap items-center gap-2" aria-label="Share options">
    <button type="button" onClick={() => void share()} className="inline-flex items-center gap-2 rounded-full border border-[var(--edge)] bg-[var(--field)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]"><Share2 size={15} />Share</button>
    <button type="button" onClick={() => void copy(window.location.href, "link")} className="inline-flex items-center gap-2 rounded-full border border-[var(--edge)] bg-[var(--field)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]">{copied === "link" ? <Check size={15} /> : <Copy size={15} />} {copied === "link" ? "Copied" : "Copy link"}</button>
    {code && <button type="button" onClick={() => void copy(code, "code")} className="inline-flex items-center gap-2 rounded-full border border-[var(--edge)] bg-[var(--field)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--tint)]">{copied === "code" ? <Check size={15} /> : <Copy size={15} />} {copied === "code" ? "Code copied" : "Copy code"}</button>}
    {error && <span role="status" className="text-xs text-rose-600">{error}</span>}
  </div>;
}
