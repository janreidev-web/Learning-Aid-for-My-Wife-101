import type { Metadata } from "next";
import { Fredoka, JetBrains_Mono, Nunito } from "next/font/google";
import { CaptionBanner } from "@/components/layout/CaptionBanner";
import { Navbar } from "@/components/layout/Navbar";
import { AppProvider } from "@/components/providers/AppProvider";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
});

export const metadata: Metadata = {
  title: "LikhaLab — Interactive AI & Gesture Classroom (Grades 1–6)",
  description:
    "Interactive elementary learning platform powered by local computer vision, gesture recognition, 3D Earth exploration, and sketch AI.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FFFBF2] text-slate-900">
        <AppProvider>
          <Navbar />
          <main className="flex-1 pb-16">{children}</main>
          <CaptionBanner />
        </AppProvider>
      </body>
    </html>
  );
}
