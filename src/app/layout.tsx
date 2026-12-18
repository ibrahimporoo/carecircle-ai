import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareCircle AI – Familie, Alltag, Unterstützung",
  description:
    "Seniorenfreundliche Plattform, die Seniorinnen und Senioren, Angehörige und Partner mit einem KI-Assistenten im Alltag verbindet.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
