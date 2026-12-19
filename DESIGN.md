# SAFESPOT Kuala Kangsar: design direction

Source: the owner's brief as recorded in antislop audits 001-004 (map first, floating navigation, Liquid Glass, an Apple reference for restraint, Malay terminology), plus the decisions recorded in audit 006 (2026-12-18). Items marked *proposed* came from the audit and still need the owner's confirmation.

Reading this as: a civic GIS app for drivers and passengers in Kuala Kangsar, in a calm map-first style with theme-adaptive glass chrome. Dial: ENERGY 2 / RHYTHM 1 / MOTION 1 *(proposed)*

- ENERGY 2: a public civic tool. It should feel calm and trustworthy, with one confident accent, and never loud.
- RHYTHM 1: an app, not a landing page. Screens repeat the same frames (map + sidebar, page header + cards) so people learn them once.
- MOTION 1: hover and press feedback, plus transitions that show where content came from (drawer, modal, accordion, alert). No entrance choreography.

## Identity

SAFESPOT maps environmental safety indicators at stops in Kuala Kangsar, Perak: fuel stations, R&R areas, lay-bys and recreation parks. The audience is drivers and passengers deciding where to stop, plus administrators who review submissions. The map is the product. Every other screen supports reading or improving it.

Identity motif: the score marker, a rounded pill that carries the location ID and its average score. The same pill appears in the list, the popup and the comparison table.

## Colour

| Role | Light | Dark | Reason |
|---|---|---|---|
| Glass chrome (top bar, map controls) | white 85% (bar) / 95% (floating), border `#e2e8f0` | `#060c18` 85% / `#0d1526` 95%, border white 10-15% | The JomSubuh glass recipe. It follows the theme, so the chrome never fights the map. |
| Primary action and links | `#0284c7` / hover `#0369a1` | `#38bdf8` | The one accent. It marks actions, not decoration. |
| Focus ring | `--focus-ring: #0369a1` | `#38bdf8` | 5.9:1 and 8.5:1 against the surfaces around them. |
| Positive tier | `#15803d` on `#dcfce7` | same | White text on the fill passes 5.0:1. |
| Needs attention | `#b45309` on `#fef3c7` | same | White text on the fill passes 5.0:1. |
| Low indicators | `#dc2626` on `#fee2e2` | same | White text on the fill passes 4.8:1. |
| Not assessed | `#64748b` on `#f1f5f9` | same | Neutral, so a missing score never looks like a result. |
| Secondary text | `--slate-600` (`#475569`) | `#94a3b8` | `--slate-500` fails 4.5:1 on the page background. |

Gradients are allowed only on active states that already use the primary colour. Glow is allowed only on the selected marker.

## Type

Plus Jakarta Sans (400 to 700), falling back to the system UI font. *Proposed reason:* open counters and clear numerals keep scores like 3.8 and 4.0 easy to tell apart at 11 px, and it handles long Malay compound labels without crowding. Use sentence case for labels, with no wide-tracked uppercase except table headers.

## Surfaces and glass

Glass follows the owner's chosen reference, JomSubuh (github.com/zis3c/JomSubuh, MIT, 2026-12-18): translucent surfaces that follow the theme, a backdrop blur, a 1px slate-200 or white 10-15% border, and no inner glow or pointer-following highlight. The accent stays SAFESPOT sky blue instead of JomSubuh emerald.

- Docked top bar: white 85% (dark `#060c18` 85%), blur 12px, bottom border only, no shadow.
- Floating map pill and map trigger: white 95% (dark `#0d1526` 95%), blur 12px, 1px border, Tailwind `shadow-lg`. The trigger is round, 44 px.
- Map menu: solid white (dark `#111c33`), blur 24px, 16 px radius, Tailwind `shadow-2xl`.
- Menu items and nav: hover slate-100 (dark white 6%). Selected uses sky-50 with sky-800 text (dark sky 15% with sky-300 text).
- Tokens: `--g-*` on `.liquid-glass` in `app.css`, and `[data-theme='dark'] .liquid-glass` in `dark-mode.css`.

Glass is used on those three surfaces only (audit 006 #13). The sidebar, legend, popups, toast and modal backdrop are solid `--bg-surface`. Map tiles outside the Kuala Kangsar boundary are dimmed with a flat wash, not blurred, so the service area stays visible.

Shadows mark elevation only: drawers, modals and map overlays.

## Icons

- lucide-react for interface actions (stroke 1.9 to 2.2, rounded joins), chosen because it matches the custom indicator glyphs.
- `IndicatorSymbol` for the ten environmental indicators. These are SAFESPOT's own drawings, not a published standard.
- Not used: Star, Award, sparkle or any rating glyph. A score is an indicator average, not a review.
- Compare uses `Columns2`, because the comparison is a side-by-side table.

## Motion

- Drawer, modal, alert, accordion and popup transitions are 200 to 320 ms.
- The selected marker pulses three times, then holds a static ring.
- The offline icon pulses three times.
- Everything is switched off under `prefers-reduced-motion: reduce`.
- No staggered list entrances, sheens or fade-ups.

## Copy (Bahasa Melayu)

- Tier names are the same everywhere:
  - average score: Positif, Perlu perhatian, Indikator rendah, Belum dinilai
  - single indicator: Positif, Perlu perhatian, Rendah, Belum dinilai
- Never write a safety verdict ("selamat", "berisiko"). Scores describe recorded environmental indicators. The disclaimer in `src/utils/safety.js` is the reference wording.
- Verification labels:
  - "Disahkan di Lapangan" only when a named verifier and an inspection date exist
  - "Maklumat dibekalkan pengguna · belum disahkan" for supplied data
  - "Data Simulasi" for demonstration records
- No em dashes. Use a colon, a comma or parentheses.

## Interaction and access

- Every control has a visible label. The navigation shows icon + short label, stacked on phones.
- Tap targets are at least 44 x 44 px.
- Dialogs (location drawer, photo viewer, edit form, QR share) use `src/hooks/useDialog.js`: focus moves in, Tab stays inside, Escape closes, and focus returns to the opener.
- Data views name the cause and the next action in their empty, loading and error states. A failed database read shows a banner with "Cuba lagi" instead of silently showing the browser copy.
