import type { Metadata } from "next";
import { Figtree, Geist_Mono } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });

const description =
  "Data and analytics engineer with an applied physics background, building data pipelines, AI systems and practical software.";

export const metadata: Metadata = {
  title: "Marc Cedric Asas · Data and Analytics Engineer",
  description,
  metadataBase: new URL("https://marccedricasas.vercel.app"),
  icons: {
    icon: [{ url: "/favicon.jpg", type: "image/jpeg" }],
    apple: [{ url: "/favicon.jpg", type: "image/jpeg" }]
  },
  openGraph: {
    title: "Marc Cedric Asas · Data and Analytics Engineer",
    description,
    type: "website"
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
      <body className="font-sans">{children}</body>
    </html>
  );
}
