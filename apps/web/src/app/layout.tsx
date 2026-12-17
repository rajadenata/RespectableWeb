import "@respectable/ui/src/theme/tokens.css";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "@fontsource/playfair-display/600.css";
import "@fontsource/playfair-display/700.css";
import "@fontsource/cinzel-decorative/400.css";
import "@fontsource/cinzel-decorative/700.css";
import "@fontsource/cinzel-decorative/900.css";
import "./public.css";
import type { Metadata } from "next";
import Script from "next/script";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Respectable Generation",
  description: "Respectable Generation — website publik dan CMS multi-website.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Script
          id="cms-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(!location.pathname.startsWith('/cms'))return;var t=localStorage.getItem('rg-theme-admin')||localStorage.getItem('rg-theme');if(t==='dark'){document.documentElement.classList.add('dark')}}catch(e){}})();",
          }}
        />
        <div className="bg-[var(--color-surface)] font-[var(--font-body)] text-[var(--color-ink)] antialiased">{children}</div>
      </body>
    </html>
  );
}
