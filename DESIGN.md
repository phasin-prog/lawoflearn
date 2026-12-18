---
name: นิติรามฯ x งานคดี (RU Law Pre-Degree)
description: Minimal Editorial Legal reading and exam-prep system modeled after a Thai statute book.
colors:
  court-seal-crimson: "#8B1E24"
  crimson-tint: "#F5EBEB"
  forest-verified: "#166534"
  warm-paper: "#FAF9F5"
  pure-sheet: "#FFFFFF"
  subtle-vellum: "#F3F1EC"
  hairline-stone: "#E6E3DC"
  charcoal-ink: "#18181B"
  slate-ink: "#4B4B53"
  muted-graphite: "#5C5C66"
  on-accent-light: "#FFFFFF"
  on-accent-dark: "#18181B"
  overlay-light: "rgba(24, 24, 27, 0.42)"
  overlay-dark: "rgba(0, 0, 0, 0.62)"
typography:
  headline:
    fontFamily: "IBM Plex Sans Thai, system-ui, -apple-system, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  title:
    fontFamily: "IBM Plex Sans Thai, system-ui, -apple-system, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "IBM Plex Sans Thai, system-ui, -apple-system, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.625
  statute-body:
    fontFamily: "Sarabun, IBM Plex Sans Thai, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.85
  label:
    fontFamily: "IBM Plex Sans Thai, system-ui, -apple-system, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.3
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.court-seal-crimson}"
    textColor: "{colors.on-accent-light}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-ink:
    backgroundColor: "{colors.charcoal-ink}"
    textColor: "{colors.warm-paper}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  button-secondary:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  card-container:
    backgroundColor: "{colors.pure-sheet}"
    rounded: "{rounded.lg}"
    padding: "16px"
  input-field:
    backgroundColor: "{colors.warm-paper}"
    textColor: "{colors.charcoal-ink}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  chip-filter:
    backgroundColor: "{colors.pure-sheet}"
    textColor: "{colors.slate-ink}"
    rounded: "{rounded.sm}"
    padding: "4px 10px"
---

# Design System: นิติรามฯ x งานคดี

## Overview

**Creative North Star: "The Statute Book"**

The interface is designed as a pocket Thai statute book: calm, unhurried, and built for sustained legal reading and exam recall on mobile devices. Rather than competing for attention with bright dashboards, gradients, or multi-colored status badges, the surface recedes into warm paper and charcoal ink so that statutory text, Supreme Court rulings, and legal phrasing remain the undisputed focal point.

Every structural decision favors restraint and typographic clarity. Hairline borders and generous vertical rhythm organize dense legal hierarchies without visual clutter, while a single restrained crimson accent marks active legal references and primary study actions.

**Key Characteristics:**
- Warm paper canvas (`#FAF9F5`) paired with crisp white reading sheets (`#FFFFFF`) and dark charcoal ink (`#18181B`), with full dark-mode parity (`#111113` / `#18181B`).
- Zero drop shadows, zero gradients, and zero decorative emojis; depth is communicated strictly through `1px` hairline borders and surface contrast.
- Dual-font Thai pairing separating clean UI navigation (`IBM Plex Sans Thai`) from generous, book-grade statutory prose (`Sarabun` at `1.85` line height).
- Single primary accent (`Court-Seal Crimson`) reserved for active section numbers, current navigation state, and primary actions.

## Colors

A quiet, high-contrast paper-and-ink palette anchored by a single crimson accent and neutral stone hairlines.

### Primary
- **Court-Seal Crimson** (`#8B1E24`, dark `#E06C75`): Used for active navigation items, section numbers (`มาตรา ...`), Deka judgment numbers, primary action buttons, and the left reading bar on statutory text.
- **On Accent** (`--on-accent`: `#FFFFFF` light, `#18181B` dark): Text/icon color placed on Court-Seal Crimson surfaces. Use `text-on-accent` instead of raw white so dark-mode buttons keep ≥4.5:1 contrast (white on `#E06C75` is only 3.2:1).
- **Overlay** (`--overlay`): Backdrop behind modal sheets and the Quick Jump dialog (`bg-overlay`); use the token instead of raw `bg-black/40`. `theme-color` follows `--paper` (`#FAF9F5` light / `#111113` dark).

### Neutral
- **Warm Paper** (`#FAF9F5`, dark `#111113`): Main application background designed to reduce glare during long study sessions.
- **Pure Sheet** (`#FFFFFF`, dark `#18181B`): Primary card, modal sheet, and interactive control surface.
- **Subtle Vellum** (`#F3F1EC`, dark `#222226`): Segmented control tracks, subtle progress tracks, and secondary tag fills.
- **Hairline Stone** (`#E6E3DC`, dark `#2A2A2F`): `1px` borders, list dividers, and rule lines.
- **Charcoal Ink** (`#18181B`, dark `#F4F4F5`): Primary headings, statutory text, and high-contrast ink buttons.
- **Slate Ink** (`#4B4B53`, dark `#B4B4BC`): Secondary descriptions, case excerpts, and metadata.
- **Muted Graphite** (`#5C5C66`, dark `#9898A3`): Captions, section counts, and inactive tab labels (tuned to maintain WCAG AA contrast on both Warm Paper and Subtle Vellum).

### Named Rules
**The One Voice Rule.** The primary accent (`Court-Seal Crimson`) is reserved for ≤10% of any given screen—marking active statutory numbers, current tab state, and primary actions. Never introduce competing rainbow badges.

**The Semantic Token Rule.** Components reference semantic CSS custom properties (`--paper`, `--surface`, `--subtle`, `--hairline`, `--ink`, `--accent`) rather than raw hex values so light and dark themes switch atomically.

## Typography

**Display & UI Font:** IBM Plex Sans Thai (with system-ui fallback)
**Statute Reading Font:** Sarabun (with IBM Plex Sans Thai fallback)

**Character:** Crisp geometric Thai letterforms (`IBM Plex Sans Thai`) handle compact mobile controls, labels, and tabular counts, while traditional looped Thai book lettering (`Sarabun`) gives statutory articles and hypothetical exam prompts effortless long-form legibility.

### Hierarchy
- **Headline** (700, `1.25rem` / 20px, line-height `1.3`): Page-level titles such as course roadmap headings.
- **Title** (700, `0.875rem` / 14px, line-height `1.4`): Course titles, case titles, and section sheet headers.
- **Statute Body** (400, `1.0625rem` / 17px default adjustable `14–22px` via `--law-font-size`, line-height `1.85`): Legal code articles and hypothetical exam prompts using `.font-law`. Using `.font-law` applies the user's font-size setting app-wide; compact list/search snippets add `.font-law-snippet` to stay at 12px.
- **Body** (400, `0.75rem` / 12px, line-height `1.625`): Case summaries, Deka holdings, and instructional copy.
- **Label** (600, `0.6875rem` / 11px, line-height `1.3`): Metadata, tab labels, and section chips.

### Named Rules
**The Tabular Numerals Rule.** Use `tabular-nums` on all section counts, case counts, progress ratios, and mastery scores so numbers align cleanly across lists.

## Layout

Single-column mobile-first reading container (`max-w-2xl`, centered) with `16px` horizontal padding (`px-4`), `20px` vertical content padding (`py-5`), and `96px` bottom clearance (`pb-24`) above the fixed bottom navigation bar.

- **Header:** Sticky minimal bar (`py-3`) with `1px` bottom hairline border, displaying app title on the left and tabular database counts on the right.
- **Bottom Navigation:** Fixed 5-column grid (`min-h-[52px]` per tab) with safe-area bottom padding (`pb-safe`).
- **Spacing Rhythm:** Tight `8px–10px` gaps inside related card groups (`space-y-2` / `space-y-2.5`), `16px–28px` separation between distinct sections (`space-y-4` / `space-y-7`).

## Elevation & Depth

Flat and restrained (`box-shadow: none` across all cards, chips, and inputs). Depth and grouping are conveyed strictly through tonal contrast between Warm Paper (`#FAF9F5`) and Pure Sheet (`#FFFFFF`), `1px` hairline borders (`#E6E3DC`), and backdrop-blurred sticky bars (`backdrop-blur-sm`).

### Named Rules
**The Flat-By-Default Rule.** Surfaces remain flat at rest with zero drop shadows. Focus state uses a crisp `2px` `--accent` outline with `2px` offset (`:focus-visible`).

## Shapes

Controlled, book-like geometry:
- `6px` (`rounded-md`): Filter chips, section reference pills, and segmented tab items.
- `8px` (`rounded-lg`): Action buttons, text inputs, textareas, and search result containers.
- `12px` (`rounded-xl`): Content cards, Deka flow nodes, and grouped list containers.
- `16px` (`rounded-t-2xl` / `rounded-2xl`): Bottom-sheet modal dialog (`SectionDetailSheet`).

**Reading Accent Rule:** Unboxed statutory prose uses a `2px` left vertical bar (`border-l-2 border-accent pl-4`) rather than a full box. Full rounded cards never carry thick one-sided accent borders.

## Components

Refined, tactile, and restrained—every interactive control uses minimum `32px–52px` touch targets and crisp `1px` borders.

### Buttons
- **Shape:** Gently rounded (`8px` radius).
- **Primary:** Solid `Court-Seal Crimson` (`#8B1E24`) with `text-on-accent` for primary study actions (`สุ่มโจทย์`, `สร้างโจทย์จากมาตรานี้`).
- **Ink Action:** Solid `Charcoal Ink` (`#18181B`) with `Warm Paper` text for save/confirm actions (`บันทึกโน้ต`, `จำได้แล้ว`).
- **Secondary:** `Warm Paper` fill with `1px` `Hairline Stone` border and `Charcoal Ink` text.
- **Focus:** `2px` solid `--accent` outline with `2px` offset on `:focus-visible`.

### Chips
- **Style:** `Pure Sheet` or `Warm Paper` background, `1px` `Hairline Stone` border, `6px` radius, `min-h-[30px]` to `min-h-[34px]`.
- **State:** Selected state flips to solid `Charcoal Ink` with `Warm Paper` text (or `Court-Seal Crimson` for source filters).

### Cards / Containers
- **Corner Style:** `12px` radius (`rounded-xl`).
- **Background:** `Pure Sheet` (`#FFFFFF` / dark `#18181B`).
- **Shadow Strategy:** None (flat).
- **Border:** `1px` solid `Hairline Stone` (`#E6E3DC` / dark `#2A2A2F`), or `divide-y` hairlines for list containers.
- **Internal Padding:** `16px` (`p-4`).

### Inputs / Fields
- **Style:** `Warm Paper` (`#FAF9F5`) or `Pure Sheet` background, `1px` `Hairline Stone` border, `8px` radius, `10px 12px` padding.
- **Focus:** Accent border and `:focus-visible` ring with `--accent` caret color.

### Navigation
- **Bottom Bar:** Fixed 5-column mobile bar (`ภาพรวม`, `คอร์สติว`, `ประมวล`, `ฝึกสอบ`, `ค้นหา`) with `1.5` stroke Lucide icons (`2.0` when active) and `Court-Seal Crimson` active text (`aria-current="page"`).
- **Underline Tabs:** `2px` bottom border in `Court-Seal Crimson` for active sub-views (`ผังมาตรา` / `ผังฎีกา` / `เรียงมาตรา`).

## Do's and Don'ts

### Do:
- **Do** use semantic CSS tokens (`--paper`, `--surface`, `--hairline`, `--ink`, `--accent`) for every color assignment.
- **Do** render statutory articles and exam hypotheticals in `.font-law` (`Sarabun`, `1.85` line height, inheriting `--law-font-size`) for effortless Thai reading.
- **Do** use `text-on-accent` (never `text-white`) on accent-filled surfaces so light/dark contrast stays WCAG AA.
- **Do** preserve `min-h-[32px]` to `min-h-[52px]` touch targets and explicit `aria-label` / `role` attributes on all controls.
- **Do** provide helpful empty states with a one-tap filter reset button.

### Don't:
- **Don't** add gradient backgrounds, gradient text, or drop shadows to cards or banners.
- **Don't** use emojis (`✅`, `❌`, `💡`) or Unicode glyphs in place of Lucide `1.5`-stroke icons or plain Thai labels.
- **Don't** place thick one-sided accent borders on rounded cards (`border-t-2` or `border-l-2` on `rounded-xl`).
- **Don't** add eyebrows/kickers above headings or lock viewport pinch-zoom (`user-scalable=no`).
