import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Click — Shared Memories, Instantly",
  description:
    "Click is a collaborative event photo-sharing platform. Create a shared space for your event, let everyone upload photos at full quality, and download them all in one place.",
  keywords: "photo sharing, event photos, collaborative gallery, QR code photos, wedding photos, party photos",
  openGraph: {
    title: "Click — Shared Memories, Instantly",
    description: "Share event photos with everyone. Full quality. No WhatsApp compression.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=DM+Mono:wght@300;400;600&family=DM+Sans:wght@300;400;500&family=Prata&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="grain" />
        {children}
      </body>
    </html>
  );
}
