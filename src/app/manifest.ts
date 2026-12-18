import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CareCircle AI – Familie, Alltag, Unterstützung",
    short_name: "CareCircle AI",
    description:
      "Seniorenfreundliche Plattform für Tagesplan, Erinnerungen und Familienzusammenhalt mit einem KI-Assistenten in einfacher Sprache – Deutsch, English, العربية.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ec",
    theme_color: "#134e4a",
    lang: "de",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
