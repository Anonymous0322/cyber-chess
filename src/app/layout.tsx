import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CyberChess 3D — Neon Geometric Chess",
  description:
    "A cinematic 3D neon chess experience. Procedural geometric pieces, tactical high-angle camera, and theatrical capture sequences.",
  applicationName: "CyberChess 3D",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CyberChess 3D",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#04060a",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-abyss text-[#e6f4fa] antialiased">{children}</body>
    </html>
  );
}
