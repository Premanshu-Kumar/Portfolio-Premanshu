import type { Metadata, Viewport } from "next";
import "@fontsource/cinzel/400.css";
import "@fontsource/cinzel/600.css";
import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import CaseWindow from "@/components/CaseWindow";
import DragonCursor from "@/components/DragonCursor";
import DragonSky from "@/components/DragonSky";
import Nav from "@/components/Nav";
import Opening from "@/components/Opening";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://premanshu.netlify.app"),
  title: { default: "Premanshu Kumar | Data science and machine learning", template: "%s | Premanshu Kumar" },
  description:
    "Data science and machine learning student. Projects in deep learning, predictive analytics, AI agents and medical imaging, with the results and the limits of each.",
};
export const viewport: Viewport = { themeColor: "#0f151c" };

// Runs before first paint: the opening belongs to the main page; skip it on other pages, repeat views, deep links and reduced motion.
// Netlify also adds a comment and blank lines to the head, which make React throw the page away and rebuild it; take them out first.
const opening = `for(const n of [...document.head.childNodes])if(n.nodeType===3||n.nodeType===8&&n.data.includes('Netlify'))n.remove();try{if(sessionStorage.getItem('opened')||location.pathname!=='/'||location.hash||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.dataset.opening='done'}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: opening }} /></head>
      <body>
        {/* the sky, cursor and windows live here so they carry on between pages */}
        <DragonSky />
        <div id="page">
          <a className="skip" href="#main">Skip to content</a>
          <Nav />
          <main id="main" tabIndex={-1}>{children}</main>
          <footer className="wrap">© 2026 Premanshu Kumar</footer>
        </div>
        <CaseWindow />
        <Opening />
        <DragonCursor />
      </body>
    </html>
  );
}
