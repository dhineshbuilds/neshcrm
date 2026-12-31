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
  const thumbRef = useRef<HTMLSpanElement>(null);
  const busyRef = useRef(false);

  const handleToggle = async () => {
    if (busyRef.current) return;

    const btn = btnRef.current;
    const thumb = thumbRef.current;
    const root = document.documentElement;
    const nextIsDark = !root.classList.contains("dark");

    // Blur mouse focus so no focus ring box stays stuck around the pill
    btn?.blur();

    // Always anchor the wave cleanly at the center of the active thumb/pill
    const rect = (thumb ?? btn)?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 48;
    const y = rect ? rect.top + rect.height / 2 : 28;

    const doc = document as ViewTransitionDoc;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      setDomTheme(nextIsDark);
      return;
    }

    busyRef.current = true;
    root.classList.add("theme-switching");
    root.dataset.themeTransition = "active";

    // Promote the clicked pill & sliding thumb into their own View Transition
    // layers so the thumb glides & morphs live while the full-page wave expands.
    if (btn) btn.style.viewTransitionName = "theme-pill";
    if (thumb) thumb.style.viewTransitionName = "theme-thumb";

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    try {
      const transition = doc.startViewTransition(() => {
        setDomTheme(nextIsDark);
        // Synchronous flush so the new snapshot captures 100% final borders/colors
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
          duration: 760,
          easing: "cubic-bezier(0.33, 1, 0.68, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await transition.finished;
    } catch {
      setDomTheme(nextIsDark);
    } finally {
      if (btn) btn.style.viewTransitionName = "";
      if (thumb) thumb.style.viewTransitionName = "";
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
