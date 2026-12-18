import type { Metadata } from "next";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Light Neo-Brutalist multi-discipline engineering platform for discovering projects, exploring verified components, and simulating designs.",
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "Discover engineering projects, explore verified components, and simulate designs on the bench.",
    url: "/",
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description:
      "Discover engineering projects, explore verified components, and simulate designs on the bench.",
  },
  keywords: [
    "engineering",
    "electronics",
    "robotics",
    "mechanical engineering",
    "electrical engineering",
    "IoT",
    "hardware components",
    "schematics",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f8faf7] text-ink-pure antialiased selection:bg-[#ccff00] selection:text-black">
        {children}
      </body>
    </html>
  );
}
