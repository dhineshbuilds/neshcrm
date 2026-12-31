"use client";

import { useRef } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "neshcrm-theme";

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

function setDomTheme(isDark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Ignore storage errors
  }
}

export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const busyRef = useRef(false);

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (busyRef.current) return;

    const root = document.documentElement;
    const nextIsDark = !root.classList.contains("dark");

    const rect = btnRef.current?.getBoundingClientRect();
    const x =
      e.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth - 48);
    const y = e.clientY || (rect ? rect.top + rect.height / 2 : 28);

    const doc = document as ViewTransitionDoc;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    // Disable all element CSS transitions during the theme flip so Chrome
    // never snapshots mid-transition stale white/dark borders, and style
    // recalculation finishes in a single instant frame.
    root.classList.add("theme-switching");

    if (!doc.startViewTransition || prefersReducedMotion) {
      setDomTheme(nextIsDark);
      // Flush styles before re-enabling hover transitions
      void root.offsetHeight;
      requestAnimationFrame(() => {
        root.classList.remove("theme-switching");
      });
      return;
    }

    busyRef.current = true;
    root.dataset.themeTransition = "active";

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    try {
      const transition = doc.startViewTransition(() => {
        setDomTheme(nextIsDark);
        // Force synchronous style flush so ::view-transition-new(root)
        // captures 100% final dark/light borders and backgrounds at t=0
        void root.offsetHeight;
      });

      await transition.ready;

      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 340,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await transition.finished;
    } catch {
      setDomTheme(nextIsDark);
    } finally {
      delete root.dataset.themeTransition;
      root.classList.remove("theme-switching");
      busyRef.current = false;
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleToggle}
      aria-label="Toggle dark theme"
      title="Toggle theme"
      className="theme-toggle-pill group relative inline-flex h-8 w-[60px] shrink-0 items-center rounded-full border border-gray-200 bg-gray-100 p-1 hover:border-[#4500A0]/45 focus:outline-none cursor-pointer"
    >
      {/* Background track icons */}
      <span className="flex w-full items-center justify-between px-1">
        <Sun className="h-3.5 w-3.5 text-amber-500/80" />
        <Moon className="h-3.5 w-3.5 text-indigo-400/80" />
      </span>

      {/* Pure CSS-driven thumb (0ms response, zero hydration flicker) */}
      <span className="theme-toggle-thumb pointer-events-none absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-full shadow-sm">
        <Sun className="theme-icon-sun h-3.5 w-3.5" />
        <Moon className="theme-icon-moon h-3.5 w-3.5" />
      </span>
    </button>
  );
}
