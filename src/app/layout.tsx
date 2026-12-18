import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_URL = "https://carecircle-ai-ecru.vercel.app";
const TITLE = "CareCircle AI – Familie, Alltag, Unterstützung";
const DESCRIPTION =
  "CareCircle AI verbindet Seniorinnen und Senioren, Angehörige und Partner in einer ruhigen, seniorenfreundlichen Plattform: Tagesplan, Erinnerungen an Medikamente und Termine, ein KI-Assistent in einfacher Sprache mit Quellen und Sicherheitsregeln – auf Deutsch, Englisch und Arabisch (العربية).";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s · CareCircle AI",
  },
  description: DESCRIPTION,
  keywords: [
    "CareCircle AI",
    "Senioren",
    "Angehörige",
    "Pflege",
    "Erinnerungen",
    "Medikamente",
    "Termine",
    "KI-Assistent",
    "Familienkalender",
    "senior care",
    "family care coordination",
    "رعاية كبار السن",
    "Next.js",
    "TypeScript",
  ],
  authors: [{ name: "Ibrahim Abdo", url: "https://github.com/ibrahimporoo" }],
  creator: "Ibrahim Abdo",
  category: "health",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "CareCircle AI",
    locale: "de_DE",
    alternateLocale: ["en_US", "ar_EG"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#134e4a",
  width: "device-width",
  initialScale: 1,
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "CareCircle AI",
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "HealthApplication",
  operatingSystem: "Web",
  inLanguage: ["de", "en", "ar"],
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "EUR",
  },
  author: {
    "@type": "Person",
    name: "Ibrahim Abdo",
    url: "https://github.com/ibrahimporoo",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
