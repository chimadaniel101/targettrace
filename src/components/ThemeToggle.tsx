"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "dark" | "light";
type ThemeApi = { apply: () => Theme; toggle: () => Theme; next: () => number };

const api = () => (window as unknown as { __theme?: ThemeApi }).__theme;

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const t = api();
    if (!t) return;
    setTheme(t.apply());

    // Switch by itself at 08:00 / 17:00 while the page stays open.
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      const ms = Math.min(t.next() - Date.now() + 500, 2 ** 31 - 1);
      timer = setTimeout(() => {
        setTheme(t.apply());
        arm();
      }, ms);
    };
    arm();

    // Timers are throttled in background tabs, so re-check when the tab comes back.
    const onVisible = () => !document.hidden && setTheme(t.apply());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const flip = () => {
    const t = api();
    if (t) setTheme(t.toggle());
  };

  return (
    <button
      onClick={flip}
      aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
      title={theme === "light" ? "Dark mode" : "Light mode"}
      className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-card text-muted transition-colors hover:bg-card-hi hover:text-fg"
    >
      {theme === null ? null : theme === "light" ? <Moon size={17} strokeWidth={1.75} aria-hidden="true" /> : <Sun size={17} strokeWidth={1.75} aria-hidden="true" />}
    </button>
  );
}
