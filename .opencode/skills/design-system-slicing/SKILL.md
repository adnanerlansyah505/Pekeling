---
name: design-system-slicing
description: Use this skill whenever you slice, build, restyle, or review any frontend UI in the Pekeling repo. It enforces token-only colors, reuse of existing UI primitives, and the Figma-aligned layout/typography conventions so implementations never drift from the established design system.
---

# Design System Slicing

Pekeling's UI must be built from the tokens and primitives already defined in the repo. Freehand colors are forbidden. This skill is the guardrail for every frontend slicing task (landing page, auth, dashboard, settings, mockups, new screens).

## When to use

- Implementing a new page, section, component, or mockup from a Figma design or screenshot.
- Restyling or "fixing the look" of existing UI.
- Reviewing a UI diff for design-system compliance.
- Adding a color that does not seem to exist yet.

## Non-negotiable rules

1. **Colors come only from `src/app/globals.css` tokens.** Never write hex, `rgb()`, `hsl()`, or bare CSS color names inside `className`, `cva` variants, or inline `style` in UI code.
   - Forbidden: `text-[#153f2c]`, `bg-[#142d22]`, `border-[#d6ddcf]`, `style={{ color: '#fff' }}`, `bg-[red]`.
   - Allowed: `text-foreground`, `bg-card`, `border-map-border`, `text-primary`, `bg-vendor-screen`.
2. **Add a token first, then use it.** If the design needs a color that has no token, add it to `:root` **and** `.dark` in `src/app/globals.css`, expose it in `@theme inline` as `--color-<name>`, and only then use `bg-<name>` / `text-<name>` / `border-<name>`. Never add the raw value in a component instead.
3. **Semantic tokens over raw ones.** Use `foreground`/`muted-foreground`/`primary`/`card`/`destructive` for text and surfaces. Use the domain tokens (`map-*`, `vendor-*`, `lime`, `stale`, `inactive`, `warning`, `on-dark*`) only for the specific mockups/surfaces they were created for.
4. **Reuse UI primitives.** Use the existing `Button`, `Input`, `Label`, `Badge`, `Card`, `Alert`, `Logo` from `src/components/ui` and `src/components/brand`. Do not rebuild them locally. Use `Button size="pill"` for pill buttons; do not re-implement pill radii by hand.
5. **Do not cross the BFF boundary.** UI must not import `@/server/db/*`, `@/server/modules/*/repository`, `drizzle-orm`, or `postgres`. Call the BFF via `@/lib/api-client`. ESLint already enforces this.
6. **Preserve the layout conventions.**
   - Page container: `mx-auto w-full max-w-[81rem] px-6` (1440px frame with 96px padding → 1248px content). Use the local `CONTAINER` constant on landing sections; use `container-page` elsewhere.
   - Section rhythm: `py-[5.5rem]` for post-hero landing sections; hero uses `lg:py-20`.
   - Step grids: 3 equal columns, `md:grid-cols-3 md:gap-10`, left-aligned eyebrow + heading above them.
   - Vendor split: `lg:grid-cols-[479px_1fr] lg:gap-[92px]`, phone on the left.
   - Radius: use `--radius` (`rounded-xl`/`rounded-2xl`) and existing arbitrary radii only when a mockup requires it (`rounded-[32px]` map, `rounded-[40px]` phone).
7. **Typography stays on the design scale.** Use Tailwind's `text-xs`…`text-6xl`, `font-bold`, `tracking-tight`, and `leading-[1.15]`/`leading-[1.08]` as used in the existing sections. Do not invent one-off font sizes unless the design token scale cannot express them.
8. **Indonesian UI copy.** All new labels, buttons, and helper text stay in Indonesian, matching `PRD.md`.
9. **Do not change behavior.** Slicing is presentation only. Auth, BFF routes, middleware, and business rules are out of scope.

## Token reference

| Purpose | Classes |
| --- | --- |
| Page background / ink | `bg-background`, `text-foreground` |
| Muted text | `text-muted-foreground` |
| Primary action / links | `bg-primary`, `text-primary`, `hover:bg-primary` |
| Card / raised surface | `bg-card`, `text-card-foreground`, `border-border`, `border-divider` |
| Lime highlight / fresh status | `bg-lime`, `text-lime-foreground` |
| Stale / inactive status | `bg-stale`, `bg-inactive` |
| Warning action | `bg-warning`, `text-warning-foreground` |
| Map mockup | `bg-map-bg`, `bg-map-block`, `bg-map-road`, `border-map-border`, `bg-map-pin` |
| Vendor phone mockup | `bg-vendor-screen`, `bg-vendor-surface`, `bg-vendor-surface-raised`, `bg-vendor-section` |
| On-dark text/borders | `text-on-dark`, `text-on-dark-muted`, `border-on-dark-muted` |
| FAQ surface | `bg-faq-bg` |
| Destructive | `bg-destructive`, `text-destructive-foreground` |

Dark-mode variants are already defined in `.dark`; token classes adapt automatically. Never hard-code a dark-only color in a component.

## Workflow

1. Read `src/app/globals.css` and list the available tokens before writing any color class.
2. Read the relevant existing section (`src/app/(public)/page.tsx`) and reuse its constants (`CONTAINER`, `INK`, `MUTED`, `EYEBROW`) and primitives.
3. If a color is missing, add the token in `:root` + `.dark` + `@theme inline` first, with a semantic name. Update `docs/design-system.md`.
4. Implement using only token classes and existing primitives.
5. Verify:
   - `npm run typecheck`
   - `npm run lint` (includes the `design-system/no-hardcoded-colors` rule)
   - `npm run test`
   - `npm run build`
6. If the task is visual, render the page and compare against the design before declaring done.

## Enforcement

`npm run lint` fails on hard-coded colors in `src/**/*.tsx` via the custom ESLint rule in `scripts/eslint/no-hardcoded-colors.mjs`. Do not disable the rule to make a change pass; add the missing token instead.

## Quick checklist

- [ ] No `#[0-9a-f]`, `rgb(`, `hsl(`, or bare CSS color names in any `className` or inline `style`.
- [ ] Every color class maps to a token in `globals.css`.
- [ ] New tokens added to `:root`, `.dark`, and `@theme inline`.
- [ ] Existing UI primitives reused; no duplicate button/input/card styles.
- [ ] Container, section padding, grid, and typography follow the conventions above.
- [ ] `typecheck`, `lint`, `test`, and `build` all pass.
