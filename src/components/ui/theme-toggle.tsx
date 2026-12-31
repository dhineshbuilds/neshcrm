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
  const iconRef = useRef<HTMLSpanElement>(null);
  const busyRef = useRef(false);

  const handleToggle = async () => {
    if (busyRef.current) return;

    const btn = btnRef.current;
    const thumb = thumbRef.current;
    const icon = iconRef.current;
    const root = document.documentElement;
    const nextIsDark = !root.classList.contains("dark");

    // Measure exact center of the toggle pill before starting transition
    const rect = btn?.getBoundingClientRect();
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
    root.classList.add("theme-switching");
    root.dataset.themeTransition = "active";

    // Promote 3 clean, zero-overflow layers:
    // 1. Pill track  2. Solid gliding circle  3. Spinning Sun/Moon icon
    if (btn) btn.style.viewTransitionName = "theme-pill";
    if (thumb) thumb.style.viewTransitionName = "theme-thumb";
    if (icon) icon.style.viewTransitionName = "theme-thumb-icon";

    try {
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
          duration: 680,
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
      if (icon) icon.style.viewTransitionName = "";
      delete root.dataset.themeTransition;
      root.classList.remove("theme-switching");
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
      className="theme-toggle-pill relative inline-flex h-8 w-[62px] shrink-0 items-center rounded-full border p-[3px] cursor-pointer select-none"
    >
      {/* Pixel-centered background track icons */}
      <span className="pointer-events-none grid h-full w-full grid-cols-2 items-center">
        <span className="flex h-6 w-6 items-center justify-center justify-self-start">
          <Sun className="theme-track-sun h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
        <span className="flex h-6 w-6 items-center justify-center justify-self-end">
          <Moon className="theme-track-moon h-3.5 w-3.5" strokeWidth={2.2} />
        </span>
      </span>

      {/* Solid gliding circular thumb (never shrinks or turns transparent) */}
      <span
        ref={thumbRef}
        className="theme-toggle-thumb pointer-events-none absolute top-[3px] left-[3px] flex h-6 w-6 items-center justify-center rounded-full"
      >
        {/* Separate inner icon layer that rotates & morphs inside the solid thumb */}
        <span
          ref={iconRef}
          className="theme-thumb-icon flex h-4 w-4 items-center justify-center"
        >
          <Sun className="theme-icon-sun h-3.5 w-3.5" strokeWidth={2.4} />
          <Moon className="theme-icon-moon h-3.5 w-3.5" strokeWidth={2.4} />
        </span>
      </span>
    </button>
  );
}
