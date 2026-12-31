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

function persistThemePreference(isDark: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Ignore storage errors
  }
}

export function ThemeToggle() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const thumbRef = useRef<HTMLSpanElement>(null);
  const busyRef = useRef(false);

  const handleToggle = async () => {
    if (busyRef.current) return;

    const btn = btnRef.current;
    const thumb = thumbRef.current;
    const root = document.documentElement;
    const nextIsDark = !root.classList.contains("dark");

    // Measure origin before starting transition (no forced reflow later)
    const rect = (thumb ?? btn)?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
    const y = rect ? rect.top + rect.height / 2 : 28;
    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    btn?.blur();

    const doc = document as ViewTransitionDoc;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      root.classList.toggle("dark", nextIsDark);
      root.style.colorScheme = nextIsDark ? "dark" : "light";
      persistThemePreference(nextIsDark);
      return;
    }

    busyRef.current = true;

    // Suppress CSS hover transitions before snapshotting so no mid-transition
    // borders are captured, without touching universal `*` selectors.
    root.classList.add("theme-switching");
    root.dataset.themeTransition = "active";

    if (btn) btn.style.viewTransitionName = "theme-pill";
    if (thumb) thumb.style.viewTransitionName = "theme-thumb";

    try {
      // Keep the synchronous snapshot callback minimal (one classList flip only —
      // no colorScheme rebuild across hundreds of <select>s, no forced reflow).
      const transition = doc.startViewTransition(() => {
        root.classList.toggle("dark", nextIsDark);
      });

      persistThemePreference(nextIsDark);

      await transition.ready;

      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 640,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await transition.finished;
    } catch {
      root.classList.toggle("dark", nextIsDark);
      persistThemePreference(nextIsDark);
    } finally {
      if (btn) btn.style.viewTransitionName = "";
      if (thumb) thumb.style.viewTransitionName = "";
      delete root.dataset.themeTransition;
      root.classList.remove("theme-switching");
      // Defer native UA control colorScheme update until after the animation
      // so hundreds of native <select> elements never block the click start.
      root.style.colorScheme = nextIsDark ? "dark" : "light";
      busyRef.current = false;
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleToggle}
      aria-label="Toggle dark theme"
      title="Switch theme"
      className="theme-toggle-pill relative inline-flex h-8 w-[60px] shrink-0 items-center rounded-full border p-[3px] cursor-pointer select-none"
    >
      {/* Pixel-aligned 2-slot icon track */}
      <span className="grid h-full w-full grid-cols-2 items-center">
        <span className="flex h-6 w-6 items-center justify-center justify-self-start">
          <Sun className="theme-track-sun h-3.5 w-3.5" />
        </span>
        <span className="flex h-6 w-6 items-center justify-center justify-self-end">
          <Moon className="theme-track-moon h-3.5 w-3.5" />
        </span>
      </span>

      {/* Animated sliding thumb */}
      <span
        ref={thumbRef}
        className="theme-toggle-thumb pointer-events-none absolute top-[3px] left-[3px] flex h-6 w-6 items-center justify-center rounded-full"
      >
        <Sun className="theme-icon-sun h-3.5 w-3.5" />
        <Moon className="theme-icon-moon h-3.5 w-3.5" />
      </span>
    </button>
  );
}
