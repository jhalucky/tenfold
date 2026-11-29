"use client";

const THEME_SCRIPT =
  "try{if(localStorage.theme==='dark')document.documentElement.classList.add('dark')}catch(e){}";

/** Runs before paint on the server HTML; inert on the client so React 19 does not warn. */
export function ThemeInitScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}
