import { createRealtime, rawSql } from "@neon/realtime";

export const realtime = createRealtime({
  secret: process.env.NEON_REALTIME_SECRET!,
  db: "neondb",
});

export function publicHealthQuery() {
  return rawSql<{ ok: boolean }>("SELECT true AS ok");
}
