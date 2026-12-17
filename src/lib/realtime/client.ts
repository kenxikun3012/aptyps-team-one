import { createRealtimeClient } from "@neon/realtime/client";

export const realtimeClient = createRealtimeClient({
  url: process.env.NEXT_PUBLIC_NEON_REALTIME_URL!,
});
