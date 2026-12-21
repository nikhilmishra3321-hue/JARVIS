import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "J.A.R.V.I.S. Assistant",
    short_name: "JARVIS",
    description: "Voice-controlled Iron Man style assistant",
    start_url: "/",
    display: "standalone",
    background_color: "#05070d",
    theme_color: "#0a0e17",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
