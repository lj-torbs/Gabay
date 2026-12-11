import type { Metadata } from "next";
import { Inter, Spline_Sans_Mono } from "next/font/google";
import "material-symbols/outlined.css";
import "./globals.css";
import { GabayProvider } from "@/lib/store";
import { PersistentAppShell } from "@/components/AppShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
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
    var raw = localStorage.getItem("gabay_app_state_v2") || localStorage.getItem("gabay_app_state_v1");
    if (!raw) return;
    var parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;
    var root = document.documentElement;
    if (parsed?.darkMode === true) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    var density = parsed?.settings?.density;
    if (density === "Compact" || density === "Spacious") {
      root.dataset.density = density;
    }
    var font = parsed?.settings?.fontFamily;
    if (font === "Inter" || font === "Plus Jakarta Sans" || font === "Spline Sans Mono") {
      root.dataset.font = font;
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
      className={`${inter.variable} ${splineMono.variable} h-full antialiased`}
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
