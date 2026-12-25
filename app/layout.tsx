import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import { ClickBurst } from "@/components/effects/click-burst";
import { DitherReveal } from "@/components/effects/dither-reveal";
import { PixelClouds } from "@/components/effects/pixel-clouds";
import { Sidebar } from "@/components/sidebar";
import { Starfield } from "@/components/starfield";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const description =
  "Engineering Consultant (Data & GenAI) at Thinking Machines and an Applied Physics grad from UP. I build data pipelines, GenAI apps and side projects.";

export const metadata: Metadata = {
  title: "Marc Cedric Asas · Engineering Consultant, Data & GenAI",
  description,
  metadataBase: new URL("https://marccedricasas.vercel.app"),
  openGraph: {
    title: "Marc Cedric Asas · Engineering Consultant, Data & GenAI",
    description,
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Marc Cedric Asas · Engineering Consultant, Data & GenAI",
    description
  }
};

// Sets theme and sidebar width before first paint, so nothing flashes or jumps on load.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.dataset.theme=t;document.documentElement.dataset.sidebar=localStorage.getItem("sidebar")==="collapsed"?"collapsed":"open"}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html className={`${figtree.variable} ${geistMono.variable}`} lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="font-sans">
        <DitherReveal />
        <Starfield />
        <PixelClouds />
        <ClickBurst />
        <Sidebar />
        <div className="main-shift relative z-[1]">{children}</div>
        <Analytics />
      </body>
    </html>
  );
}
