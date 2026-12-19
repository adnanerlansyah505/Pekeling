# Implementation Requirements — Pekeling Design System (Revised)

## Overview
Figma-based design system for the Pekeling PWA, mapping Figma tokens and components to the Next.js/Tailwind v4/shadcn codebase. Presentation-layer only; no auth/BFF behavior changes.

**Revision notes**: Corrected an initial implementation that broke layouts by (1) constraining `.container-page` max-width to 72px instead of 72rem, (2) overriding Tailwind's standard text scale with tiny px values, (3) remapping `--muted` to orange and `--destructive` to gray, (4) treating Figma px padding values as Tailwind unit multipliers (`px-24` = 96px, not 24px), and (5) dropping `{...props}` from `Card`/`CardTitle`. All five issues are fixed in this revision.

## Project Context
- **File key**: `P53ow639OKf7gXK6jXCGVd`
- **PRD version**: v1.2 (source of truth)
- **Platform**: PWA only
- **Copy**: Indonesian throughout
- **Architecture**: Next.js 15 App Router, BFF in `src/app/api`, domain in `src/server`

## Implemented Changes

### 1. `src/app/globals.css`
- Figma hex palette mapped to shadcn-compatible semantic tokens:
  - `--background`: `#faf9f4` / `#142d22` (dark)
  - `--foreground`: `#153f2c` / `#f8faf4`
  - `--primary`: `#246b48`, `--primary-foreground`: `#ffffff`
  - `--secondary`: `#faf9f4`, `--secondary-foreground`: `#153f2c`
  - `--muted`: `#f0f1e8` (proper muted surface, NOT orange), `--muted-foreground`: `#5d6d61`
  - `--accent`: `#dff3af`, `--accent-foreground`: `#153f2c`
  - `--destructive`: `#c0392b` (proper red, NOT gray)
  - `--success`: `#246b48`, `--border`: `#bac9ba`, `--input`: `#c9d4c8`, `--ring`: `#246b48`
- Figma-specific extras: `--lime`, `--stale`, `--inactive`, `--warning`, `--map-*`, `--vendor-section`, `--faq-bg`, `--divider`
- All extras exposed via `@theme inline` as `--color-*` for Tailwind utilities
- **Standard Tailwind text scale preserved** (no `--text-*` overrides)
- **Standard Tailwind spacing scale preserved**
- `.container-page` restored: `max-width: 72rem`, `padding-inline: 1rem`

### 2. `src/components/ui/button.tsx`
- Preserved original structure; added `lime` variant and `pill` size
- `pill` size: `h-11 rounded-full px-6 text-sm font-semibold` (Figma 24px horizontal padding = Tailwind `px-6`, NOT `px-24`)
- All standard variants intact (default, outline, secondary, ghost, destructive, link)

### 3. `src/components/ui/input.tsx`
- Height: `h-13` (52px) — Tailwind's 13-step = 3.25rem = 52px
- Full border: `border border-input` (NOT `border-b`)
- Radius: `rounded-xl`
- Placeholder: `placeholder:text-muted-foreground` (#5d6d61)
- Focus ring: `focus-visible:ring-2 focus-visible:ring-ring`
- Invalid state: `aria-[invalid=true]:border-destructive`

### 4. `src/components/ui/label.tsx`
- `text-sm font-medium text-foreground` (14px, medium weight, dark green)

### 5. `src/components/ui/badge.tsx`
- Preserved original variants; added:
  - `fresh`: `bg-lime text-lime-foreground` (#dff3af bg, #153f2c text)
  - `stale`: `bg-stale text-foreground` (#fce4c2 bg)
  - `inactive`: `bg-inactive text-foreground` (#e6e9e1 bg)

### 6. `src/components/ui/card.tsx`
- Restored `{...props}` on `Card` and `CardTitle` (was accidentally dropped)
- Radius: `rounded-2xl` (16px)
- Surface: `bg-card`, border: `border-border`, shadow: `shadow-sm`

### 7. `src/components/ui/alert.tsx`
- `warning` variant uses `bg-warning/10 border-warning/30` (orange)
- All other variants preserved with correct semantic colors

### 8. `src/components/brand/logo.tsx`
- Restored Next.js `Link` (was replaced with plain `<a>`, breaking client-side navigation)
- Uses simple SVG glyph + "Pekeling" text
- `cn()` utility for className composition

### 9. `src/components/auth/auth-shell.tsx`
- Flat `bg-background` (#faf9f4) instead of radial-gradient backdrop
- Preserved Logo, title, description, footer structure

### 10. `src/app/layout.tsx`
- themeColor: `#faf9f4` (light) / `#142d22` (dark)
- Preserved original body classes (no broken `font-[var(--font-inter)]`)
- Metadata unchanged

### 11. `src/app/(auth)/layout.tsx`
- Flat `bg-background` container (no radial gradient)

### 12. `src/app/(public)/page.tsx`
- Restored original working structure with corrected imports (BellRing)
- Hero, features strip, steps, vendor CTA, footer
- All colors via Tailwind tokens (no broken arbitrary CSS variables)

### 13. `src/app/(app)/beranda/page.tsx` & `settings/page.tsx`
- Restored original working structure (no broken `font-[var(--font-inter)]`)
- Uses new color tokens via Tailwind classes

### 14. `docs/design-system.md`
- Complete token/component mapping with corrected values

## Verification Results
- `npm run typecheck` ✅ — No errors
- `npm run lint` ✅ — No errors, no warnings
- `npm run test` ✅ — 18 tests passed
- `npm run build` ✅ — Production build successful

## Notes
- Figma MCP rate limit (Starter plan) prevented fresh design context in the revision; corrections made from extracted tokens and code analysis
- All auth/BFF behavior preserved
- ESLint rule enforced: UI must not import `@/server/db/*`, `drizzle-orm`, or `postgres`
- All copy remains Indonesian
- PWA only; no Docker, no APK, no Play Store
