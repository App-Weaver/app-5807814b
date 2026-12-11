import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Toy Box Jailbreak",
  description:
    "Mobile-first Risograph tower defense game where cat towers defend the Nap Cushion from 10 waves of runaway cat toys.",
};

export const viewport: Viewport = {
  themeColor: "#2B2344",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
