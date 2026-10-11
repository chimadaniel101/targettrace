import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, Sora } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import Header from "@/components/Header";
import HeaderAccount from "@/components/HeaderAccount";
import Footer from "@/components/Footer";
import ChatWidget from "@/components/ChatWidget";
import { themeScript } from "@/lib/theme-script";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Headlines: Sora, bold and tight. Body text: IBM Plex Sans.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "TargetTrace | Hire verified tradespeople in California",
  description:
    "Find verified plumbers, electricians, engineers, masons and more in your city. Every worker is reviewed before they appear.",
  // preview card when the site is shared on WhatsApp, Facebook, etc. (the full logo)
  openGraph: {
    title: "TargetTrace | Verified tradespeople in California",
    description: "Find verified plumbers, electricians, engineers, masons and more in your city.",
    images: [{ url: "/logo-full.jpg", width: 1254, height: 1254, alt: "TargetTrace" }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${plexSans.variable} ${plexMono.variable} ${sora.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeScript,
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <Header
          account={
            <Suspense fallback={null}>
              <HeaderAccount />
            </Suspense>
          }
        />
        {children}
        <Footer />
        <ChatWidget />
      </body>
    </html>
  );
}
