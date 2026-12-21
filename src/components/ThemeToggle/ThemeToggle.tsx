"use client";

import { useEffect, useState } from "react";
import {
  applyTheme,
  readStoredTheme,
  storeTheme,
  systemTheme,
  type Theme,
} from "@/lib/theme";
import styles from "./ThemeToggle.module.css";

export type ThemeToggleProps = {
  className?: string;
};

export function ThemeToggle({ className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    // Reads browser-only state (localStorage, system preference) after hydration.
    const initial = readStoredTheme() ?? systemTheme();
    setTheme(initial);
    applyTheme(initial);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
    storeTheme(next);
  }

  return (
    <button
      type="button"
      className={className ? `${styles.toggle} ${className}` : styles.toggle}
      aria-pressed={theme === "dark"}
      onClick={toggle}
    >
      <span aria-hidden="true">{theme === "dark" ? "☾" : "☀"}</span> Dark mode
    </button>
  );
}
