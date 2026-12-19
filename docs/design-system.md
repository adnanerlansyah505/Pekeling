# Design System — Pekeling

This document maps Figma tokens and components to Tailwind v4 primitives and the current codebase implementation. Presentation-layer only (no auth/BFF changes).

---

## Color Tokens

| Figma Token | Value | Tailwind v4 CSS Variable | Usage |
| --- | --- | --- | --- |
| Background (light) | `#faf9f4` | `--background` | Root, pages, cards |
| Background (dark) | `#142d22` | `--background` (dark) | Dark mode |
| Dark Green | `#153f2c` | `--foreground` | Primary text, headings |
| Primary Green | `#246b48` | `--primary` | Primary actions, buttons |
| Lime | `#dff3af` | `--accent` / `--lime` | Status fresh, highlights |
| Secondary Surface | `#faf9f4` | `--secondary` | Subtle backgrounds |
| Muted Surface | `#f0f1e8` | `--muted` | FAQ/info surfaces |
| Muted Text | `#5d6d61` | `--muted-foreground` | Secondary text |
| Border | `#bac9ba` | `--border` | Input borders, dividers |
| Input Border | `#c9d4c8` | `--input` | Input borders |
| Stale | `#fce4c2` | `--stale` | Status stale |
| Inactive | `#e6e9e1` | `--inactive` | Status inactive |
| Warning (orange) | `#f6b780` | `--warning` | Warning states |
| Map background | `#e8eedc` | `--map-bg` | Map canvas |
| Map blocks | `#d7e1ca` | `--map-block` | Map geometry |
| Map roads | `#fcfcf5` | `--map-road` | Roads |
| Vendor section | `#eaf0e4` | `--vendor-section` | Vendor section bg |
| FAQ background | `#f0f1e8` | `--faq-bg` | FAQ section bg |
| Divider | `#dbe3d9` | `--divider` | Section dividers |
| Map border | `#d6ddcf` | `--map-border` | Map card/pin borders |
| Map pin | `#e9c46a` | `--map-pin` | Map mockup vendor pin |
| Map user dot | `#7dd3fc` | `--map-user` | Customer position on the live search map |
| Vendor screen | `#142d22` | `--vendor-screen` | Phone mockup screen |
| Vendor surface | `#1f4531` | `--vendor-surface` | Phone mockup badge |
| Vendor raised surface | `#1d3c2c` | `--vendor-surface-raised` | Phone mockup location card |
| On-dark text | `#ffffff` | `--on-dark` | Text on dark surfaces |
| On-dark muted text | `#bccbbe` | `--on-dark-muted` | Secondary text on dark surfaces |
| Auth panel | `#000000` | `--auth-panel` | Dark marketing panel on auth screens |

All tokens have dark-mode values and are exposed in `@theme inline` as `--color-<name>`.

---

## Typography

- **Font family**: `Inter` (via `--font-inter`, with system fallbacks)
- **Weights**: Regular (400), Medium (500), SemiBold (600), Bold (700)
- **Type scale**: Uses Tailwind v4 default scale (`text-xs` through `text-5xl`) with standard responsive sizing. Figma-specific display sizes (42px–84px) are applied via arbitrary values (`text-[42px]`, etc.) only where needed.

---

## Radius Scale

| Radius | CSS Class | Usage |
| --- | --- | --- |
| Pill | `rounded-full` (via `size="pill"`) | Buttons, badges |
| Card | `rounded-2xl` (16px) / `rounded-xl` (12px) | Cards, inputs |
| Small | `rounded-sm` | Smaller controls |
| Medium | `rounded-md` | Default controls |
| Large | `rounded-lg` | Default buttons |

---

## Spacing Scale

Uses Tailwind v4 default spacing scale (4px base: `p-1` = 4px, `p-2` = 8px, `p-3` = 12px, `p-4` = 16px, `p-6` = 24px, `p-8` = 32px, etc.). Figma common values map directly:

| Figma px | Tailwind class |
| --- | --- |
| 8 | `p-2` |
| 12 | `p-3` |
| 16 | `p-4` |
| 20 | `p-5` |
| 24 | `p-6` |
| 28 | `p-7` |
| 32 | `p-8` |
| 40 | `p-10` |
| 44 | `p-11` |
| 58 | `p-14` |
| 72 | `p-18` |
| 88 | `p-22` |
| 96 | `p-24` |

---

## Component Variants

### Button

| Variant | Background | Text |
| --- | --- | --- |
| default | `bg-primary` | `text-primary-foreground` |
| outline | `border border-input bg-background` hover `bg-accent` | Hover accent |
| secondary | `bg-secondary` | `text-secondary-foreground` |
| ghost | Transparent, hover `bg-accent` | Hover accent |
| destructive | `bg-destructive` | `text-destructive-foreground` |
| link | Transparent | `text-primary` underline |
| lime | `bg-lime` (#dff3af) | `text-lime-foreground` (#153f2c) |

**Sizes**: default (`h-10 px-4 py-2`), sm (`h-9 rounded-md px-3`), lg (`h-11 px-6 text-base`), icon (`size-10`), pill (`h-11 rounded-full px-6 text-sm font-semibold`)

### Input

- Height: `h-13` (52px)
- Radius: `rounded-xl`
- Border: `1px solid var(--input)` (#c9d4c8)
- Surface: `bg-background` (#faf9f4)
- Placeholder: `text-muted-foreground` (#5d6d61)
- Focus ring: `var(--ring)` (#246b48)

### Badge

| Variant | Background | Text |
| --- | --- | --- |
| default | `bg-primary/12` | `text-primary` |
| secondary | `bg-secondary` | Secondary text |
| outline | `border-border` | Muted text |
| success | `bg-success/15` | Success text |
| fresh | `bg-lime` (#dff3af) | Dark green |
| stale | `bg-stale` (#fce4c2) | Foreground |
| inactive | `bg-inactive` (#e6e9e1) | Foreground |

### Card

- Radius: `rounded-2xl` (16px)
- Surface: `bg-card` (#ffffff light, #142d22 dark)
- Border: `var(--border)`
- Shadow: `shadow-sm`

### Alert

| Variant | Background | Border |
| --- | --- | --- |
| default | `bg-muted/50` | `border-border` |
| info | `bg-secondary` | `border-border` |
| success | `bg-success/10` | `border-success/30` |
| warning | `bg-warning/10` | `border-warning/30` |
| destructive | `bg-destructive/10` | `border-destructive/30` |

### Label

- Font: `text-sm font-medium` (14px, weight 500)
- Color: `text-foreground` (#153f2c)

---

## Figma-to-Code Mapping Summary

| Figma Frame | Code Component |
| --- | --- |
| Pill buttons | `Button` with `variant="pill"` / `size="pill"` |
| Input fields | `Input` with Figma color tokens |
| Status badges | `Badge` with `fresh`/`stale`/`inactive` variants |
| Search/input form | `Input` component |
| Filter chips | `Button` with pill/secondary variants |
| Location freshness cards | `Card` + status `Badge` |
| Vendor cards | `Card` with structured layout |
| Map info/legend/controls | Tailwind utilities + custom components |
| Auth cards/forms | `AuthSplitShell` + shared `Field`/`PhoneField`/`OtpInput` components |
| OTP screens | `OtpInput` (presentational, 6 digits) on login/register/recovery/verification |
| Vendor area picker | `AreaPicker` (area list, location name, radius) + `AreaMap` (Leaflet pin) |

---

## Responsive Patterns

- Desktop (1440px): `container-page` max-width 72rem (1152px) with responsive padding
- Landing page: local `CONTAINER = 'mx-auto w-full max-w-[81rem] px-6'` → 1248px content at 1440px (96px page padding)
- Mobile (390px): 16px horizontal padding via `container-page`
- Standard Tailwind breakpoints: `sm:` (640px), `md:` (768px), `lg:` (1024px)

---

## Implementation Notes

- All colors use CSS custom properties (`var(--color)`) derived from Figma palette
- Dark mode uses the same tokens with dark-variant values
- Font: Inter with system fallbacks (no local font file bundled)
- ESLint rule: UI must not import `@/server/db/*`, `drizzle-orm`, or `postgres`
- ESLint rule: `design-system/no-hardcoded-colors` rejects hex/rgb/hsl/bare colors in `src/**/*.tsx` `className`/`style`; add a token in `globals.css` instead
- Slicing workflow is enforced by the `design-system-slicing` skill (`.opencode/skills/design-system-slicing/SKILL.md`)
- All copy remains Indonesian
- OTP screens are presentational only; integration is a separate task
- The vendor area picker uses Leaflet + free OSM raster tiles through `src/platform/map.ts`; no WebGL, API key, geocoding, or routing API. Pin/radius colours are read from `--map-pin` at runtime, so they follow the active theme. The MapLibre/OpenFreeMap style remains configured in `src/platform/map.ts` for the future full map.
