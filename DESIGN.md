---
name: Ares
description: Attack Surface Management console for MSSPs and their client organizations.
colors:
  # Dark theme (the default)
  ares-purple: "#4141a2"
  ares-purple-hover: "#4e4eba"
  lavender: "#b8b3d8"
  lavender-muted: "#9d98c6"
  night: "#1e1e2e"
  panel: "#2a2a3e"
  raised: "#363650"
  sunken: "#18182a"
  hairline: "#3d3d5c"
  bone: "#f0efec"
  bone-secondary: "#d5d0e4"
  slate-muted: "#9ca5b1"
  # Light theme
  paper: "#f5f5f9"
  sheet: "#ffffff"
  wash: "#eef0f6"
  sunken-light: "#e9ebf2"
  hairline-light: "#d8dce6"
  ink: "#1e1e2e"
  ink-secondary: "#363650"
  ink-muted: "#575e6e"
  lavender-muted-light: "#5f5a8c"
  # Signal tones: dark / light
  signal-red: "#ff9494"
  signal-red-light: "#a81b1b"
  signal-orange: "#ffa761"
  signal-orange-light: "#963410"
  signal-amber: "#edc032"
  signal-amber-light: "#764805"
  signal-green: "#4ade80"
  signal-green-light: "#125c2c"
  signal-blue: "#8cbcff"
  signal-blue-light: "#1d4bbd"
typography:
  headline:
    fontFamily: "Roboto Flex, Segoe UI, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
  stat:
    fontFamily: "Roboto Flex, Segoe UI, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "Roboto Flex, Segoe UI, system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 700
  body:
    fontFamily: "Roboto Flex, Segoe UI, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Roboto Flex, Segoe UI, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
  code:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.8rem"
rounded:
  none: "0px"
spacing:
  xs: "0.35rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1.25rem"
components:
  button-primary:
    backgroundColor: "{colors.ares-purple}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
  button-primary-hover:
    backgroundColor: "{colors.ares-purple-hover}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
  input:
    backgroundColor: "{colors.night}"
    textColor: "{colors.bone}"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.none}"
    padding: "{spacing.lg}"
  nav-link-active:
    backgroundColor: "{colors.ares-purple}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "0.5rem 0.75rem"
  table-cell:
    padding: "0.55rem 0.85rem"
---

# Design System: Ares

## Overview

**Creative North Star: "The Control Room"**

Ares is an operations desk. An operator sits at it for hours, working through thousands of rows across many client organizations, so the screen stays dense, quiet and predictable. Surfaces are flat panels separated by hairlines, and colour appears when something asks for attention: a priority, a status, an overdue date, the place you are.

The geometry comes from the angular ARES mark: square corners everywhere. Purple is the house colour and marks action and location. Dark is the default theme and light is equally first-class; both read the same variable names, so no component chooses a theme for itself.

This system rejects three things: hacker aesthetics (black with neon green, terminals, glows), generic SaaS styling (gradients, rounded shadowed cards, big decorative numbers), and surplus text or ornament (descriptive subtitles, icons in titles, anything on a dashboard outside a widget).

**Key Characteristics:**
- Compact tables and lists as the main surface.
- Flat tonal layers with 1px borders.
- Square corners.
- Signal colour reserved for state.
- Icon-only page header actions, each with a tooltip and an accessible name.

## Colors

A night-violet neutral base with one brand purple and a small set of signal tones.

### Primary
- **Ares Purple** (`--ares-accent-bg`): filled buttons, the active navigation item, checked controls, focus. The same in both themes.
- **Lavender** (`--ares-accent`, `--ares-link`): accent text on dark (page titles, figures, links). On light, Ares Purple does this job.
- **Muted Lavender** (`--ares-accent-muted`): control borders on dark, secondary accent text, markup attributes.

### Neutral
- **Night / Paper** (`--ares-bg`): page background and field wells.
- **Panel / Sheet** (`--ares-surface`): cards, dialogs, top bar.
- **Raised / Wash** (`--ares-surface-2`): card and dialog headers, secondary buttons, toolbars.
- **Hairline** (`--ares-border`): every divider and outline.
- **Bone / Ink** (`--ares-text`, `--ares-text-2`, `--ares-text-muted`): three text levels, no more.

### Signal tones
Red, orange, amber, green and blue (`--ares-tone-*`), each with a dark-theme and a light-theme value. A tag is the tone as text over a 13-15% tint of itself. Priority runs P0 red, P1 orange, P2 amber, P3 green, P4 blue. Green also means resolved or healthy.

### Named Rules
**The Signal Rule.** Red, orange, amber and green mean something about the data. They never decorate.

**The Never Colour Alone Rule.** Priority and status always carry their text (`P0`, `Open`, `Overdue`) as well as their colour.

**The Tone Token Rule.** Coloured text uses `--ares-tone-*`, which is readable on surfaces and on its own tint. Raw hex in a component breaks one of the two themes.

## Typography

**Family:** Roboto Flex (with Segoe UI, system-ui), one family for everything. **Monospace** for codes, identifiers, queries and markup.

### Hierarchy
- **Headline** (600, 1.5rem, accent colour): page title, with no icon and no subtitle.
- **Stat** (700, 1.75rem, line-height 1, accent colour): counter widgets.
- **Title** (700, 0.95rem): card section and dialog headers.
- **Body** (400, 0.875rem, line-height 1.5): navigation, content. Table text sits around 0.82-0.85rem. Long reference text stops at 75ch.
- **Label** (600, about 0.75rem, muted): column headers, field labels, tags.

### Named Rules
**The Floor Rule.** No text below `--ares-min-text` (11px, higher on phones).

## Layout

An application shell: a 56px top bar with organization and project switchers, and a contextual sidebar (210px, 56px collapsed) that becomes a drawer on phones. Content is a page header (title left, actions right) over cards, tables or a widget grid.

Spacing is tight and steps through 0.35, 0.5, 0.75 and 1.25rem.

- **Phone (up to 767px):** tables with `.ares-table--rows` become stacked rows that lead with priority and status; sorting and filtering sit behind one button; detail pages show the data before the metadata; editors use a bottom sheet instead of a side palette.
- **Tablet (768-1023px):** tighter cells; the project column of the cross-project findings table is hidden so priority and status stay visible.
- **Coarse pointers:** controls grow to 44px.

Dashboards are a grid of movable widgets and hold nothing else.

## Elevation & Depth

Flat. Depth comes from tone (background, surface, raised) and hairline borders. Cards cast no shadow.

### Shadow Vocabulary
- **Overlay** (`box-shadow: 0 8px 24px rgba(0,0,0,0.45)`; `rgba(30,30,46,0.12)` on light): popovers, select panels, date pickers.
- **Drawer** (`box-shadow: 4px 0 24px rgba(0,0,0,0.3)`): the phone navigation drawer.
- **Focus ring** (`box-shadow: 0 0 0 2px color-mix(in srgb, var(--ares-accent-bg) 30%, transparent)`): focused fields.

### Named Rules
**The Flat Panel Rule.** A shadow means the element floats above the page and will go away. Anything that stays has a border.

## Shapes

Square. `--ares-radius` is 0px and the PrimeVue preset sets every radius to 0. Only things that are circles by nature stay round: avatars, radio buttons, spinners, connection handles. Borders are 1px; controls on dark use Muted Lavender so their edge is visible.

## Components

Built on PrimeVue 4 (Aura preset, overridden) plus the `ares-*` classes in `src/assets/main.css`.

### Buttons
Plain and square.
- **Primary:** Ares Purple with white text; hover Ares Purple Hover.
- **Secondary:** drawn from the surfaces with a muted lavender border on dark, never near-white.
- **Text / icon:** page header and row actions. Icon only, with `v-tooltip` and `aria-label`.
- **Danger:** destructive actions only, always behind `confirmDialog()`.

### Tags
`AresBadge` (status, type) and `SeverityTag` (priority, uppercase with a tinted border). Tone text over its own tint, square, 0.72rem, bold.

### Cards
Surface fill, 1px hairline, square, 1.25rem padding. A card with a section header drops the padding and puts a Title row over a hairline.

### Inputs
Page-background well with a hairline border; focus turns the border purple and adds the ring. Placeholders use muted text at full opacity. Every field has a label or an `aria-label`. Unticked checkboxes and radios on dark use the raised surface with a muted lavender edge.

### Navigation
Sidebar links are 0.875rem secondary text; the current one is a solid purple block with white text.

### Tables
The signature surface. Muted bold headers that sort and filter in place, 0.55rem by 0.85rem cells, half-strength row dividers, faint zebra, whole-row hover. Selection opens a bulk action bar.

### Dashboard widgets
- **Frame:** every widget is an `.ares-card.ares-widget` with a section header naming it and a scrolling `.ares-widget-body`. Count tiles are the exception: the tile is the whole widget.
- **Count tiles:** a tile may take a red or orange tone while its count is above zero. Zero is muted.
- **Charts:** one series of categories or dates uses a single violet (`#7a68d6`). Slices and series that must be told apart use, in this order, `#3d87d6 #c9548f #7a68d6 #0f9d8a #a8862e`, then neutral. Red, orange, amber and green are kept for priority and status.

### Dialogs
Surface panel with a raised header. Creation forms warn before discarding what was typed (`useDiscardGuard`).

## Do's and Don'ts

### Do:
- **Do** read colour, border and radius from the `--ares-*` variables, and check both themes.
- **Do** keep text contrast at 4.5:1 or better.
- **Do** keep form hints, formats, limits, consequences, empty states and errors.
- **Do** call finding rank "priority" (P0-P4).
- **Do** use `confirmDialog()` for confirmations.

### Don't:
- **Don't** use black with neon green, terminal styling or glows.
- **Don't** add gradients, rounded shadowed cards or large decorative figures.
- **Don't** write descriptive subtitles or explanatory text under titles, in cards or in dialogs.
- **Don't** put icons in page titles, or labels on page header buttons.
- **Don't** place anything on a dashboard outside a widget.
- **Don't** use native `alert()` or `confirm()`.
