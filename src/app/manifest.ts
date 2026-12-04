import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NIGHT STORY AI",
    short_name: "NightStory",
    description: "Every challenge has a story. Log your hackathon live.",
    start_url: "/dashboard/activity/quick",
    display: "standalone",
    background_color: "#03040b",
    theme_color: "#03040b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
