# MONOLITH — Design System

One surface, one accent, one rhythm. The interface should read as a quiet architectural
instrument: hairline borders, generous air, champagne gold used only where it means something.

## 1. Colour tokens

All tokens are CSS custom properties on `:root` in `src/index.css`. The theme is switched by
setting `data-theme="oled"` on `<html>` (Settings → Appearance).

| Token | Midnight Emerald | Pure OLED | Role |
| --- | --- | --- | --- |
| `--bg` | `#0B1917` | `#000000` | Canvas behind every screen |
| `--surface` | `#122421` | `#0D0F0E` | Cards, sheets, inputs |
| `--surface-2` | `#172B27` | `#131615` | Toasts, tooltips, elevated chips |
| `--chrome` | `#0E1E1B` | `#080909` | Header and bottom navigation |
| `--line` | `#213B36` | `#1C2120` | 1px hairlines and dividers |
| `--line-strong` | `#2B4A44` | `#2A302E` | Focused inputs, sheet grips |
| `--gold` | `#D8B46A` | `#D8B46A` | Primary accent |
| `--gold-dim` | `#7A6740` | `#7A6740` | Partial heatmap days, quiet accent |
| `--text` | `#F4EFE6` | `#F4EFE6` | Primary text, alabaster |
| `--muted` | `#89A19C` | `#89A19C` | Secondary text |
| `--muted-2` | `#7C948F` | `#7C948F` | Labels, inactive icons |
| `--heat-0` | `#182E2A` | `#161A19` | Heatmap, empty day |
| `--danger` | `#D98B7F` | `#D98B7F` | Destructive text only |

Rules:

- Gold is for state, not decoration: active tab, progress, streak values, primary CTA, emblem.
- Never place gold behind body copy. Gold fill always pairs with `#10201C` ink.
- No glows, no neon, no drop shadows on cards. The only relief shadow is the ambient sheet,
  command palette and FAB.
- A single decorative gradient is permitted: brushed champagne inside the emblem.

## 2. Typography

| Role | Family | Size | Weight | Tracking |
| --- | --- | --- | --- | --- |
| Page title | Plus Jakarta Sans | 38px | 700 | -0.035em |
| Card title / task title | Plus Jakarta Sans | 13–14.5px | 600 | -0.01em |
| Body | Plus Jakarta Sans | 13–15px | 400 | 0 |
| Section label | Plus Jakarta Sans | 10px | 700 | 0.16em, uppercase |
| Meta / tags | Plus Jakarta Sans or Mono | 9–11px | 500 | 0.01–0.04em |
| Metrics, clocks, dates | JetBrains Mono | 10–60px | 400–500 | tabular nums |

- Fonts are self-hosted with `@fontsource` so the app is fully offline from the first launch.
- `font-variant-numeric: tabular-nums` for anything that changes: timers, counters, calendar
  numbers, streak values, review stats.
- Monospace is for *data*, not for prose.
- Section labels are architectural signage. They mark real groups and never repeat the title.

Type scale: 9 · 10 · 11 · 12 · 13.5 · 15 · 19 · 22 · 38 (px).

## 3. Spacing and layout

- Spacing scale: `4, 8, 10, 12, 16, 22, 24, 34` px.
- App shell: `max-width: 480px`, centered, `min-height: 100dvh`, 1px side rails above 520px.
- Header: 62px + safe area, sticky, chrome surface, hairline bottom border.
- Bottom nav: 64px + safe area, fixed, 4 tabs, active gold icon + label + 3px dot.
- Screen padding: `22px 16px` with `calc(nav + 34px)` bottom breathing room.
- Section heads: 24px margin above, 10px below.
- Cards: 16px radius, 1px border, 13–14px inner padding. Task/habit cards 14px radius.
- Sheets: 22px top radius, 90dvh max, 20px horizontal padding, vaul physics.

## 4. Components

**Task card** — rounded-square 21px checkbox, 600-weight title, mono meta row
(`18:00 · #sport · 2 sub-tasks`), inline focus pill (`25:00` idle, gold live `24:15` with
pause), drag handle on the right. Sub-tasks indent 40px with 1px tree lines and an elbow.

**Habit tile / card** — icon in a 33px bordered square, name, mono progress line, 4px gold
progress rail. Boolean → ring toggle, numeric → `−/+` stepper, timed → `Start 25m`.

**Heatmap** — 12px cells, 3px gaps, 52 weeks, horizontal scroll that opens at the most recent
week. Three shades plus a hidden future state. Tap a cell for a fixed tooltip above the grid.

**Omni bar** — 56px row, gold plus, 38px submit key, live token pills below the input.

**Motion** — springs `{ stiffness: 380–500, damping: 30–34 }` for taps and the tab dot;
200ms `cubic-bezier(.22,1,.36,1)` view and list transitions; 240ms accordions; sheet physics
from vaul. Continuous motion is limited to the focus ring and the live countdown.

## 5. Accessibility

- Every icon-only control has an `aria-label`; checkboxes expose `role="checkbox"` and
  `aria-checked`.
- Contrast: alabaster on emerald ≈ 15:1, muted `#89A19C` on `#122421` ≈ 5.4:1, gold on
  `#122421` ≈ 8:1. Gold on gold fill uses `#10201C` ink.
- Touch targets: 32px minimum, 44px for primary actions, 52px FAB.
- `prefers-reduced-motion` disables transitions and confetti.
- Focus rings: 1px `--gold-dim`, 2px offset.
- The palette is keyboard-first (`⌘K` / `Ctrl K`, arrows, Enter, Esc).
