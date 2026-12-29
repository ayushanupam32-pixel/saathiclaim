import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "SaathiClaim", short_name: "SaathiClaim", description: "Find what a family can claim after a road accident in India.", start_url: "/", display: "standalone", background_color: "#faf9f6", theme_color: "#0f4c5c", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
