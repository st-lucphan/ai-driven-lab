---
paths: ["src/components/**", "src/app/**"]
---

- Style with CSS Modules: `<Name>.module.css` next to `<Name>.tsx`. No inline `style={}`.
- Global tokens (colors, spacing, radius, font) live as CSS variables in `src/app/globals.css`; components use the variables, never hard-coded hex colors.
- Support light and dark via `prefers-color-scheme`.
- Interactive elements have visible `:focus-visible` styles.
