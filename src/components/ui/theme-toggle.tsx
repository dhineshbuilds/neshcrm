"use client";

import { useEffect, useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "neshcrm-theme";

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

function applyThemeToDom(isDark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", isDark);
  root.style.colorScheme = isDark ? "dark" : "light";
  try {
    localStorage.setItem(STORAGE_KEY, isDark ? "dark" : "light");
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    setMounted(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const nextDark = e.newValue === "dark";
        document.documentElement.classList.toggle("dark", nextDark);
        document.documentElement.style.colorScheme = nextDark ? "dark" : "light";
        setIsDark(nextDark);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const handleToggle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    const nextIsDark = !isDark;

    // Determine exact origin point for full-page circular wave animation
    const rect = btnRef.current?.getBoundingClientRect();
    const x =
      e.clientX || (rect ? rect.left + rect.width / 2 : window.innerWidth - 48);
    const y =
      e.clientY || (rect ? rect.top + rect.height / 2 : 28);

    const doc = document as ViewTransitionDoc;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!doc.startViewTransition || prefersReducedMotion) {
      applyThemeToDom(nextIsDark);
      setIsDark(nextIsDark);
      return;
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.dataset.themeTransition = "active";

    try {
      const transition = doc.startViewTransition(() => {
        applyThemeToDom(nextIsDark);
        setIsDark(nextIsDark);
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
          duration: 620,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );

      await transition.finished;
    } catch {
      applyThemeToDom(nextIsDark);
      setIsDark(nextIsDark);
    } finally {
      delete root.dataset.themeTransition;
    }
  };

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className="theme-toggle-pill group relative inline-flex h-8 w-[60px] shrink-0 items-center rounded-full border border-gray-200 bg-gray-100 p-1 transition-colors duration-300 hover:border-[#4500A0]/45 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]/50 cursor-pointer"
    >
      {/* Background track icons */}
      <span className="flex w-full items-center justify-between px-1 text-gray-400">
        <Sun className="h-3.5 w-3.5 text-amber-500/80" />
        <Moon className="h-3.5 w-3.5 text-indigo-400/80" />
      </span>

      {/* Animated sliding thumb */}
      <span
        className={`theme-toggle-thumb pointer-events-none absolute top-1 left-1 flex h-6 w-6 items-center justify-center rounded-full shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          mounted && isDark
            ? "translate-x-[28px] bg-[#6D28D9] text-white shadow-[0_0_12px_rgba(124,58,237,0.65)]"
            : "translate-x-0 bg-white text-amber-500"
        }`}
      >
        {mounted && isDark ? (
          <Moon className="h-3.5 w-3.5 transition-transform duration-300 rotate-0 scale-100" />
        ) : (
          <Sun className="h-3.5 w-3.5 transition-transform duration-300 rotate-0 scale-100" />
        )}
      </span>
    </button>
  );
}
