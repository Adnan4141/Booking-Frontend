import type { Metadata, Viewport } from "next";
import { Inter, Public_Sans } from "next/font/google";
import { Providers } from "@/components/providers";
import { SkipLink } from "@/components/SkipLink";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "600", "700", "800", "900"],
  display: "swap",
});

const publicSans = Public_Sans({
  subsets: ["latin"],
  variable: "--font-public-sans",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Indigo Horizon — Resource planning",
  description:
    "Orchestrate your team\u2019s on-site experience with the architectural booking dashboard.",
  applicationName: "Indigo Horizon",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f6f7f9",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body
        className="bg-background text-on-surface font-body overflow-hidden h-screen flex flex-col"
        suppressHydrationWarning
      >
        <SkipLink />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
