import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atu Hlan",
    short_name: "Atu Hlan",
    description: "Learn practical skills, share your work and meet other women building their careers.",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#ecf4ff",
    theme_color: "#092758",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
