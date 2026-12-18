"use client";

import { useEffect, useState } from "react";

export type ProfileSelection = { profileType: "main" | "secondary"; secondaryProfileId: string | null };
export function ProfileSwitcher({ value, onChange, label = "Posting as" }: { value: ProfileSelection; onChange: (value: ProfileSelection) => void; label?: string }) {
  const [options, setOptions] = useState<{ id: string; label: string; type: ProfileSelection["profileType"] }[]>([]);
  useEffect(() => { void fetch("/api/profile").then((r) => r.ok ? r.json() : null).then((data) => { if (!data?.profile) return; const next: typeof options = [{ id: "main", label: data.profile.displayName, type: "main" }]; if (data.secondary) next.push({ id: data.secondary.id, label: data.secondary.displayName, type: "secondary" }); setOptions(next); }); }, []);
  if (options.length < 2) return null;
  const selected = value.profileType === "secondary" ? value.secondaryProfileId ?? "" : "main";
  return <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "inherit" }}><span>{label}</span><select value={selected} onChange={(event) => onChange(event.target.value === "main" ? { profileType: "main", secondaryProfileId: null } : { profileType: "secondary", secondaryProfileId: event.target.value })}>{options.map((option) => <option key={option.id} value={option.id}>{option.label}{option.type === "secondary" ? " · secondary" : " · main"}</option>)}</select></label>;
}
