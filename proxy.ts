import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: ["/", "/api/health", "/api/db/health", "/api/storage/health", "/api/realtime/health", "/api/bestie/chat", "/api/bestie/history"],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|offline/|atu-offline-sw\\.js).*)"],
};
