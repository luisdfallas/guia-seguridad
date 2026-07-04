---
name: guia-seguridad-editor
description: Use when editing, adding, or restyling sections in the Escápate Rent a Car security guide HTML files (Escapate_Guia_Seguridad_ES_*.html) in this repo. Explains the shared single-file structure, color-coded section system, and reusable UI components so edits stay visually and structurally consistent.
---

# Guía de Seguridad — editing guide

## What these files are
- `Escapate_Guia_Seguridad_ES_1.html` and `Escapate_Guia_Seguridad_ES_2.html` are two self-contained, single-page HTML guides ("Guía de Seguridad – Escápate Rent a Car"), in Spanish, for car rental customers.
- Both cover the same ~11 topics (Antes de la Aventura, Consejos de Seguridad Vial, Colisiones/Emergencias, Números de Emergencia, Seguro del Auto, Auxilio Vial, Seguridad Personal, Zonas Recomendadas, Recomendaciones Generales, Ambiente, Links de Interés) but use two different accordion implementations:
  - `_1.html`: custom `.sec` / `.sec-hdr` / `.sec-body` divs toggled with inline JS (`display:none`).
  - `_2.html`: native `<details>` / `<summary>` accordion (no JS needed for toggling).
- Everything (CSS, Google Fonts link, base64 logo) is inlined in one file — no build step, no assets directory.

## Before editing
- The files are minified onto a handful of extremely long lines. Don't `Read` the whole file — inspect with `grep -o` or `sed -n '<line>p' | fold -w 200`, then use `Edit` with a unique surrounding snippet.
- If a change applies to "the guide" in general, apply it to **both** `_1.html` and `_2.html` (they're kept in sync content-wise despite the different accordion markup), unless asked to target only one version.

## Section color system
Each accordion block (`<details class="X">` in `_2`, `.sec` variant class in `_1`) uses one of these one-letter classes, which drives its icon background and title color:
`g` green (general/safety), `a` amber (caution), `r` red (danger/emergency), `b` blue (info), `n` navy, `t` teal, `p` purple.

## Reusable components (reuse these classes — don't invent new ones)
- `.tip-list` / `.tip-dot` — bulleted tip lists with numbered dots
- `.abox` (+ `.ar` / `.aa` / `.ab` / `.at`) — colored alert/callout boxes with a leading icon (`.ai`)
- `.tri` — labeled divider/badge row
- `.egrid` / `.ecard` (`.eg` / `.er` / `.eb`) — grid of emergency-number cards
- `.atbl` — plain data table
- `.zone-row` / `.zone-col` (`.zs` safe / `.zc` caution) — two-column safe-vs-caution zone lists
- `.lgrid` / `.lcard` — link list cards (used in "Links de Interés")
- `.pocket` — printable pocket-reference card at the end of the page (`.print-btn` calls `window.print()`)

## Conventions
- Content language is Spanish; match the existing tone (concise, direct, informative).
- Keep everything inline — don't extract CSS/JS into separate files.
- Preserve the WhatsApp FAB (`.fab-wa`) and back-to-top button (`.fab-top`) near the end of `<body>`.
