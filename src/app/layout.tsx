import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import ChatWidget from "@/components/ChatWidget";
import { themeScript } from "@/lib/theme-script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TargetTrace — Find the right professional for your project",
  description:
    "Hire verified plumbers, electricians, masons, architects and more across Nigeria.",
  // preview card when the site is shared on WhatsApp, Facebook, etc. (the full logo)
  openGraph: {
    title: "TargetTrace — Building your vision",
    description: "Hire verified plumbers, electricians, masons, architects and more across Nigeria.",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: themeScript,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Header />
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
