import type { Metadata } from "next";
import { Caveat, Dancing_Script, Inter, Plus_Jakarta_Sans, Spline_Sans_Mono } from "next/font/google";
import "material-symbols/outlined.css";
import "./globals.css";
import { GabayProvider } from "@/lib/store";
import { PersistentAppShell } from "@/components/AppShell";

// Lettering for the Letters page; only fetched when a letter uses it.
const letterScript = Dancing_Script({ subsets: ["latin"], variable: "--font-letter-script", preload: false });
const letterHand = Caveat({ subsets: ["latin"], variable: "--font-letter-hand", preload: false });

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Self-hosted at build time, so the page needs no request to Google Fonts.
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Gabay — Personal Management System",
  description:
    "All-in-one personal management system covering finances, tasks, goals, planning, health, and spiritual life.",
};

const INIT_THEME_SCRIPT = `
(function () {
  try {
    var raw = localStorage.getItem("gabay_prefs");
    if (!raw) return;
    var prefs = JSON.parse(raw);
    if (!prefs || typeof prefs !== "object") return;
    var root = document.documentElement;
    if (prefs.darkMode === true) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    if (prefs.density === "Compact" || prefs.density === "Spacious") {
      root.dataset.density = prefs.density;
    }
    if (prefs.theme === "blue" || prefs.theme === "purple" || prefs.theme === "red" || prefs.theme === "orange") {
      root.dataset.theme = prefs.theme;
    }
    if (prefs.fontFamily === "Inter" || prefs.fontFamily === "Plus Jakarta Sans" || prefs.fontFamily === "Spline Sans Mono") {
      root.dataset.font = prefs.fontFamily;
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${splineMono.variable} ${letterScript.variable} ${letterHand.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_THEME_SCRIPT }} />
      </head>
      <body className="min-h-full bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased">
        <GabayProvider>
          <PersistentAppShell>{children}</PersistentAppShell>
        </GabayProvider>
      </body>
    </html>
  );
}
