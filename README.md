# ASCII Marquee

A retro ASCII/cinema-marquee intro built with [Remotion](https://remotion.dev): an avatar
climbs a stepladder and spells out a project name letter by letter on a movie marquee, which
then lights up. The scene, timing and colors are driven by props so the same animation can be
re-skinned for different projects.

Two compositions are registered in [src/Root.tsx](src/Root.tsx):

- **`AsciiMarquee`** — the original "FABLE 5" intro (kept as-is for reference/backward compatibility):
  dot-matrix letters and a "NOW SHOWING" text sign.
- **`ProbantIntro`** — the PROBANT-branded version: solid glowing block letters
  (`letterStyle: 'block'`), a lit Art-Deco marquee canopy pediment in place of the text sign
  (`signStyle: 'canopy'`), and a vintage incandescent warm-up shared by the canopy's own bulbs
  and the marquee's bulb border (`bulbStyle: 'warmup'`): one pilot bulb sputters, current
  spreads to its neighbours, then a left-to-right cascade lights every bulb before settling
  into a steady alternating twinkle.

Both render at 1080x1080, 24fps, 318 frames (13.25s), matching the bundled soundtrack.

## Getting started

```bash
npm install
npm run dev
```

This opens Remotion Studio in your browser. Use the composition list in the sidebar (or the
breadcrumb at the top) to switch between `AsciiMarquee` and `ProbantIntro`.

## Testing `ProbantIntro`

- In Remotion Studio, open `http://localhost:3000/ProbantIntro` (or pick it from the sidebar)
  and scrub the timeline. Key moments to check: the avatar climbing the ladder (~frame 100),
  the word being spelled out letter by letter (frames 110-216), and the marquee lighting up
  (frame 256 onward).
- To render a single frame as a quick sanity check instead of a full video:

  ```bash
  npx remotion still src/index.ts ProbantIntro out/probant-frame.png --frame=280
  ```

## Changing the project name

Edit `projectName` in the `probantTheme` object in [src/themes.ts](src/themes.ts). Only
uppercase letters that exist in the pixel font (`FONT` in [src/sprites.ts](src/sprites.ts)) are
drawn — currently `A B E F L N O P R T` and `5`. To spell a word that needs another letter, add
a 5x7 glyph for it to `FONT` following the existing pattern.

The layout (letter spacing, centering in the marquee) and the landing timing are computed
automatically from the word's length in [src/AsciiMarquee.tsx](src/AsciiMarquee.tsx)
(`buildLetters`), so changing the word doesn't require touching any coordinates by hand.

## Changing the colors

Colors are theme objects in [src/themes.ts](src/themes.ts), passed as props to `AsciiMarquee`:

| Prop                 | Used for                                              | Required |
| -------------------- | ------------------------------------------------------ | -------- |
| `primaryColor`        | Pre-lit marquee letters; avatar (unless `avatarColor`)  | yes      |
| `secondaryColor`      | Marquee letters once lit                                | no       |
| `accentColor`         | Marquee glow/fill once lit                              | no       |
| `backgroundColor`     | Scene background                                        | no       |
| `avatarColor`         | Avatar body color                                       | no       |
| `nowShowingText`      | Text on the small sign above the marquee (text variant) | no       |
| `nowShowingLitColor`  | Color of that text once lit                             | no       |
| `letterStyle`         | `'dot'` (spaced dot-matrix) or `'block'` (solid pixels) | no       |
| `signStyle`           | `'text'` (NOW SHOWING sign) or `'canopy'` (lit Art-Deco marquee pediment) | no |
| `bulbStyle`           | `'static'` (plain dots) or `'warmup'` (bulb warm-up + twinkle) | no |

Only `projectName` and `primaryColor` are required — every other color falls back to a tint of
`primaryColor` (see the `resolved*` values in `AsciiMarquee.tsx`), so a brand-new theme can start
from a single brand color and look reasonable immediately.

To start a new project's theme, copy `probantTheme` in `src/themes.ts` into a new export, adjust
the values, and register a new `<Composition>` in `src/Root.tsx` pointing at it.

## Exporting the video

```bash
npx remotion render src/index.ts ProbantIntro out/probant-intro.mp4
```

Swap `ProbantIntro` for `AsciiMarquee` to export the original. `npm run build` only bundles the
project (`remotion bundle`); use `remotion render` as above to produce an actual video file.

## Visual points to double-check

The theme colors (`#0EA5E9` / `#38BDF8` / `#E0F2FE` on `#0A0A0A`) are a first pass. Structural
"set" elements — the marquee border dots, the stepladder — intentionally stay neutral gray in
every theme, matching the original's retro-hardware look. Revisit `STRUCTURE` in
`AsciiMarquee.tsx` if a future theme wants those tinted too.
