import type { Metadata, Viewport } from "next";
import { Archivo_Black, Caveat, IBM_Plex_Mono, Inter } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/layout/service-worker-register";
import "./globals.css";

// Inter, loaded and self-hosted by Next.js (no request to Google from the browser)
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
// Heavy display face for page titles ("meals.")
const display = Archivo_Black({ variable: "--font-display", subsets: ["latin"], weight: "400" });
// Typewriter-ish mono for small labels ("WEEK 48 · 23-29 NOV")
const mono = IBM_Plex_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });
// Handwriting for the little notes ("nice & steady!")
const hand = Caveat({ variable: "--font-hand", subsets: ["latin"], weight: ["500", "700"] });

export const metadata: Metadata = {
  title: { default: "Cadence", template: "%s · Cadence" },
  description: "Log food, weight and movement by voice. Small steps, counted.",
  appleWebApp: { capable: true, title: "Cadence", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ebe7df",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${display.variable} ${mono.variable} ${hand.variable} h-full`}>
      <head>
        {/* Applies the saved appearance before the first paint, so dark mode never flashes white */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full font-sans">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
