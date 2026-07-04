import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import { Audio } from '@remotion/media';
import {
  CELL,
  COLS,
  drawDottedH,
  drawRail,
  drawRoundedOutline,
  drawSprite,
  drawText,
  fillRect,
  Grid,
  makeGrid,
  Palette,
  setCell,
} from './grid';
import {
  FONT,
  marqueeCanopySprite,
  PIG_FRONT_A,
  PIG_FRONT_B,
  PIG_WALK_A,
  PIG_WALK_B,
} from './sprites';

export const DURATION = 318; // 13.25s @ 24fps, matches the soundtrack

export type AsciiMarqueeProps = {
  /** Word spelled out letter-by-letter on the marquee. Only characters present in FONT are drawn. */
  projectName: string;
  /** Dominant brand color: pre-lit marquee letters, and the avatar unless avatarColor is set. */
  primaryColor: string;
  /** Marquee letter color once lit. Defaults to a lighter tint of primaryColor. */
  secondaryColor?: string;
  /** Bright glow/fill color once the marquee lights up. Defaults to a pale tint of primaryColor. */
  accentColor?: string;
  /** Text on the small sign above the marquee. */
  nowShowingText?: string;
  /** "NOW SHOWING" text color once lit. Defaults to an off-white. */
  nowShowingLitColor?: string;
  /** Scene background color. */
  backgroundColor?: string;
  /** Avatar body color. Defaults to primaryColor. */
  avatarColor?: string;
  /** Marquee letter rendering: 'dot' = spaced dot-matrix (original look), 'block' = solid glowing pixels. */
  letterStyle?: 'dot' | 'block';
  /** Topper above the marquee: 'text' = the NOW SHOWING sign (original), 'canopy' = lit Art-Deco marquee pediment. */
  signStyle?: 'text' | 'canopy';
  /** Marquee bulb border: 'static' = plain dots (original), 'warmup' = vintage incandescent warm-up + alternating twinkle. */
  bulbStyle?: 'static' | 'warmup';
};

// ---- Scene geometry (grid coordinates, 90x90) ----
const MARQUEE = { x0: 20, y0: 14, x1: 68, y1: 33 };
const SIGN = { x0: 27, y0: 7, x1: 59, y1: 13 }; // 1-row gap above MARQUEE.y0, so the canopy's own base row doesn't collide with the marquee's top bulb row
const LADDER = { top: 34, bottom: 87, lTop: 36, lBot: 26, rTop: 50, rBot: 61 };
const GROUND_Y = 77; // pig sprite top row when walking at the bottom
const SHELF_Y = 29; // pig sprite top row when up at the marquee
const GLYPH_Y = 20;

const LIGHT_ON = 256;

// "Set dressing" colors shared by every theme: marquee hardware and the
// stepladder read as unlit fixtures, independent of brand colors.
const STRUCTURE = {
  dot: '#797364',
  dotDim: '#4c4840',
  ladder: '#4a443c',
  ladderDim: '#302c26',
  rung: '#3a352e',
};

// ---- Letter layout & timing ----
// Letters land one at a time between SPELL_FIRST_LAND and SPELL_LAST_LAND,
// evenly spaced by word length. The last letter always lands crooked and
// self-corrects at CROOKED_FIX_AT, mirroring the original "5" gag. These
// anchors keep the intro/outro (climb, light-on, run off) frame-identical
// regardless of how many letters the word has.
const LETTER_SPACING = 6;
const GLYPH_WIDTH = 5;
const SPELL_FIRST_LAND = 110;
const SPELL_LAST_LAND = 200;
const CROOKED_FIX_AT = 214;

type LetterSpec = {
  ch: string;
  gx: number;
  land: number;
  crooked?: boolean;
  fixAt?: number;
};

const buildLetters = (word: string): LetterSpec[] => {
  const chars = word.toUpperCase().split('').filter((ch) => FONT[ch]);
  if (chars.length === 0) return [];

  const totalWidth = (chars.length - 1) * LETTER_SPACING + GLYPH_WIDTH;
  const startGx = Math.round((MARQUEE.x0 + MARQUEE.x1) / 2 - totalWidth / 2);
  const span = SPELL_LAST_LAND - SPELL_FIRST_LAND;

  return chars.map((ch, i) => {
    const isLast = i === chars.length - 1;
    const land = isLast
      ? SPELL_LAST_LAND
      : Math.round(SPELL_FIRST_LAND + (span * i) / (chars.length - 1));
    return {
      ch,
      gx: startGx + i * LETTER_SPACING,
      land,
      ...(isLast ? { crooked: true, fixAt: CROOKED_FIX_AT } : {}),
    };
  });
};

// Pig keyframes: [frame, x, y, pose]. x/y = sprite top-left, linear between.
type Pose = 'walk' | 'run' | 'front' | 'standL';
const pigAt = (l: { gx: number }) => l.gx - 9; // head under the glyph

// Arrive 2 frames before each glyph lands and linger 2 frames after (or
// through the crooked-fix, for the last glyph) before walking on.
const buildSpellKeyframes = (
  letters: LetterSpec[],
): [number, number, number, Pose][] => {
  const frames: [number, number, number, Pose][] = [];
  letters.forEach((l, i) => {
    const isLast = i === letters.length - 1;
    const settle = isLast && l.fixAt ? l.fixAt + 2 : l.land + 2;
    frames.push([l.land - 2, pigAt(l), SHELF_Y, 'walk']);
    frames.push([settle, pigAt(l), SHELF_Y, 'walk']);
  });
  return frames;
};

const buildKeyframes = (
  letters: LetterSpec[],
): [number, number, number, Pose][] => [
  [8, -16, GROUND_Y, 'walk'],
  [52, 31, GROUND_Y, 'walk'],
  [58, 37, GROUND_Y, 'front'],
  [100, 37, SHELF_Y, 'front'], // climbed up
  ...buildSpellKeyframes(letters),
  [222, 37, SHELF_Y, 'front'],
  [252, 37, GROUND_Y, 'front'], // climbed down
  [258, 39, GROUND_Y, 'run'],
  [276, 62, GROUND_Y, 'standL'], // pause, look back at the sign
  [294, 62, GROUND_Y, 'run'],
  [312, 96, GROUND_Y, 'run'],
];

const getPig = (
  frame: number,
  keyframes: [number, number, number, Pose][],
  letters: LetterSpec[],
) => {
  if (frame < keyframes[0][0]) return null;
  const last = keyframes[keyframes.length - 1];
  if (frame >= last[0]) return null; // ran off screen
  let i = 0;
  while (i < keyframes.length - 1 && keyframes[i + 1][0] <= frame) i++;
  const [f0, x0, y0, pose] = keyframes[i];
  const [f1, x1, y1] = keyframes[i + 1];
  const t = f1 === f0 ? 0 : (frame - f0) / (f1 - f0);
  const x = Math.round(x0 + (x1 - x0) * t);
  let y = Math.round(y0 + (y1 - y0) * t);
  const moving = x0 !== x1 || y0 !== y1;
  // face left when standing looking back, or when walking leftwards
  const flip = pose === 'standL' || (pose !== 'front' && x1 < x0);

  // Hop when a letter lands (and when nudging the crooked letter straight)
  for (const l of letters) {
    if (frame >= l.land - 4 && frame <= l.land + 1) y -= 2;
    if (l.fixAt && frame >= l.fixAt - 4 && frame <= l.fixAt + 1) y -= 2;
  }
  return { x, y, pose, moving, flip };
};

// 0..1 with a startup flicker, like an old neon sign
const litAmount = (frame: number): number => {
  if (frame < LIGHT_ON) return 0;
  const t = frame - LIGHT_ON;
  if (t < 2) return 1;
  if (t < 4) return 0;
  if (t < 6) return 1;
  if (t < 7) return 0.25;
  return 1;
};

type ScenePalette = {
  bg: string;
  letter: string;
  letterLit: string;
  cream: string;
  creamEdge: string;
  tile: string;
  sparkle: string;
  body: string;
  snout: string;
  darkPx: string;
  nowShowingLit: string;
} & typeof STRUCTURE;

const buildPalette = (theme: {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  avatarColor: string;
  nowShowingLitColor: string;
}): ScenePalette => ({
  bg: theme.backgroundColor,
  letter: theme.primaryColor, // pre-lit, dominant for most of the runtime
  letterLit: theme.secondaryColor, // on the bright lit fill
  cream: theme.accentColor,
  creamEdge: theme.accentColor,
  tile: `color-mix(in srgb, ${theme.backgroundColor} 85%, white)`,
  sparkle: theme.accentColor,
  body: theme.avatarColor,
  snout: `color-mix(in srgb, ${theme.avatarColor} 72%, black)`,
  darkPx: theme.backgroundColor, // eyes read as dark cutouts against any bg
  nowShowingLit: theme.nowShowingLitColor,
  ...STRUCTURE,
});

// ---- Canopy bulbs (vintage warm-up) ----
// The marquee's outer dotted border doubles as its bulb chain. Positions are
// derived from the exact same geometry drawRoundedOutline uses (structure
// unchanged), ordered left-to-right so the phase-3 cascade sweeps across.
type Bulb = { x: number; y: number; idx: number };

const canopyBulbs = (): Bulb[] => {
  const r = 2;
  const pts: { x: number; y: number }[] = [];
  for (let x = MARQUEE.x0 + r + 1; x <= MARQUEE.x1 - r - 1; x++) {
    pts.push({ x, y: MARQUEE.y0 }, { x, y: MARQUEE.y1 });
  }
  for (let y = MARQUEE.y0 + r + 1; y <= MARQUEE.y1 - r - 1; y++) {
    pts.push({ x: MARQUEE.x0, y }, { x: MARQUEE.x1, y });
  }
  const corners: [number, number, number, number][] = [
    [MARQUEE.x0, MARQUEE.y0, 1, 1],
    [MARQUEE.x1, MARQUEE.y0, -1, 1],
    [MARQUEE.x0, MARQUEE.y1, 1, -1],
    [MARQUEE.x1, MARQUEE.y1, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    pts.push({ x: cx + sx * 1, y: cy + sy * 2 }, { x: cx + sx * 2, y: cy + sy * 1 });
  }
  // The canopy topper's own bulb positions ('*'/'.') join the same chain, so
  // they warm up and twinkle in lockstep with the border below them.
  marqueeCanopySprite.forEach((row, ry) => {
    for (let rx = 0; rx < row.length; rx++) {
      if (row[rx] === '*' || row[rx] === '.') {
        pts.push({ x: SIGN.x0 + rx, y: SIGN.y0 + ry });
      }
    }
  });
  pts.sort((a, b) => a.x - b.x || a.y - b.y);
  return pts.map((p, idx) => ({ ...p, idx }));
};

const CANOPY_BULBS = canopyBulbs();
const PILOT_IDX = 0; // leftmost bulb sputters first

// Warm-up phase boundaries (absolute frames) and steady-blink period.
const WARMUP = { pilotEnd: 25, spreadEnd: 50, cascadeEnd: 120, blinkPeriod: 18 };
// Phase-3 sweep speed: the last column starts by ~112 so every bulb reaches
// full brightness around frame 120 despite per-bulb jitter + hesitation.
const CASCADE_COL_DELAY = 56 / (MARQUEE.x1 - MARQUEE.x0);

// Deterministic per-bulb brightness, 0..1. Every quirk is seeded from the
// bulb index via Remotion's random() — never Math.random().
const bulbIntensity = (frame: number, bulb: Bulb): number => {
  const seed = random(`bulb-${bulb.idx}`);

  // Phase 3 — cascade: staggered left-to-right start, then a 4-8 frame
  // stutter (bright, dip, full) once the bulb catches.
  const start = WARMUP.spreadEnd + (bulb.x - MARQUEE.x0) * CASCADE_COL_DELAY + seed * 6;
  const hesitation = 4 + seed * 4;
  const ramp = interpolate(
    frame,
    [start, start + hesitation * 0.4, start + hesitation * 0.6, start + hesitation],
    [0, 0.75, 0.45, 1],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  // Phases 1-2 — the pilot bulb sputters alone (on 3 / off 2 / on 1 / off 4),
  // then holds ~80% while its first neighbours barely glow.
  let early = 0;
  if (bulb.idx === PILOT_IDX) {
    if (frame < WARMUP.pilotEnd) {
      const t = frame % 10;
      const on = t < 3 || t === 5;
      early = on ? 0.45 + Math.sin(frame * 0.7) * 0.15 : 0;
    } else {
      early = 0.8 + Math.sin(frame * 0.9) * 0.08;
    }
  } else if (bulb.idx <= 3 && frame >= WARMUP.pilotEnd) {
    // each neighbour hums at its own frequency so the glow never syncs up
    early = 0.15 + Math.sin(frame * (0.5 + seed * 0.4) + bulb.idx * 1.3) * 0.05;
  }

  let v = Math.max(ramp, early);

  // Organic shimmer through the cascade, fading away during stabilisation.
  if (frame >= WARMUP.spreadEnd && v > 0.05) {
    const amp = interpolate(
      frame,
      [WARMUP.cascadeEnd, WARMUP.cascadeEnd + 40],
      [0.15, 0],
      { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
    );
    v += Math.sin(frame * 0.7 + bulb.idx * 1.3) * amp;
  }

  // Phase 4 — steady alternating A/B twinkle every blinkPeriod frames.
  // Parity by grid position so adjacent bulbs alternate along every edge.
  if (frame >= WARMUP.cascadeEnd) {
    const stateA = Math.floor(frame / WARMUP.blinkPeriod) % 2 === 0;
    const parity = (bulb.x + bulb.y) % 2;
    if (parity === (stateA ? 1 : 0)) v = Math.min(v, 0.6);
  }

  return Math.min(1, Math.max(0, v));
};

// intensity -> glyph, on the vintage-bulb brightness scale
const bulbGlyph = (v: number): string =>
  v < 0.15 ? '·' : v < 0.45 ? '°' : v < 0.75 ? 'o' : v < 0.95 ? 'O' : '*';

const bulbColor = (v: number, palette: ScenePalette): string =>
  v < 0.15 ? palette.dotDim : v < 0.45 ? palette.dot : v < 0.85 ? palette.letter : palette.cream;

// Static Art-Deco accents only ('^' etc) — the canopy's own bulb positions
// ('*'/'.') are already lit by the shared CANOPY_BULBS warm-up/twinkle loop.
const drawCanopyOrnaments = (g: Grid, x: number, y: number, color: string) => {
  marqueeCanopySprite.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const ch = row[dx];
      if (ch === ' ' || ch === '*' || ch === '.') continue;
      setCell(g, x + dx, y + dy, ch, color);
    }
  });
};

type SceneConfig = {
  palette: ScenePalette;
  letters: LetterSpec[];
  keyframes: [number, number, number, Pose][];
  nowShowingText: string;
  pigPalette: Palette;
  letterStyle: 'dot' | 'block';
  signStyle: 'text' | 'canopy';
  bulbStyle: 'static' | 'warmup';
};

const drawScene = (g: Grid, frame: number, cfg: SceneConfig) => {
  const { palette, letters, keyframes, nowShowingText, pigPalette, letterStyle, signStyle, bulbStyle } = cfg;
  const lit = litAmount(frame);
  const isLit = lit > 0.5;

  // Wall mounting lines running off to the right
  drawDottedH(g, MARQUEE.x1 + 1, COLS - 1, 17, palette.dotDim, 2);
  drawDottedH(g, MARQUEE.x1 + 1, COLS - 1, 28, palette.dotDim, 2);

  // Marquee outer border: animated bulb chain, or the original plain dots
  if (bulbStyle === 'warmup') {
    for (const b of CANOPY_BULBS) {
      const v = bulbIntensity(frame, b);
      setCell(g, b.x, b.y, bulbGlyph(v), bulbColor(v, palette));
    }
  } else {
    drawRoundedOutline(
      g,
      MARQUEE.x0,
      MARQUEE.y0,
      MARQUEE.x1,
      MARQUEE.y1,
      isLit ? palette.creamEdge : palette.dot,
    );
  }
  drawRoundedOutline(
    g,
    MARQUEE.x0 + 2,
    MARQUEE.y0 + 2,
    MARQUEE.x1 - 2,
    MARQUEE.y1 - 2,
    isLit ? palette.cream : palette.dotDim,
  );

  // Lit: fill the interior with the accent color
  if (isLit) {
    fillRect(g, MARQUEE.x0 + 3, MARQUEE.y0 + 3, MARQUEE.x1 - 3, MARQUEE.y1 - 3, '#', palette.cream);
  }

  // Topper above the marquee: the NOW SHOWING sign, or the lit Art-Deco
  // canopy pediment (its bulbs are drawn by the CANOPY_BULBS loop above;
  // this only adds the static ornament accents).
  const flicker = !isLit && random(`sign-${Math.floor(frame / 3)}`) < 0.07;
  if (signStyle === 'canopy') {
    drawCanopyOrnaments(g, SIGN.x0, SIGN.y0, isLit ? palette.cream : palette.dotDim);
  } else {
    drawRoundedOutline(g, SIGN.x0, SIGN.y0, SIGN.x1, SIGN.y1, isLit ? palette.creamEdge : palette.dot);
    const signColor = isLit ? palette.nowShowingLit : flicker ? palette.dotDim : palette.dot;
    drawText(
      g,
      Math.round((SIGN.x0 + SIGN.x1) / 2 - nowShowingText.length / 2) + 1,
      10,
      nowShowingText,
      signColor,
    );
  }

  // Marquee letters
  const letterCh = letterStyle === 'block' ? '█' : '#';
  for (const l of letters) {
    const t = frame - l.land;
    if (t < -5) continue;
    // drop in from above with a 1-cell settle
    let dy = t < 0 ? t : t <= 1 ? 1 : 0;
    let dx = 0;
    if (l.crooked && l.fixAt && frame < l.fixAt) {
      dy += 2;
      dx += 1;
    }
    if (!isLit) {
      fillRect(g, l.gx - 1 + dx, GLYPH_Y - 1 + dy, l.gx + 5 + dx, GLYPH_Y + 7 + dy, '%', palette.tile);
    }
    const glyph = FONT[l.ch];
    glyph.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === '#') {
          setCell(g, l.gx + rx + dx, GLYPH_Y + ry + dy, letterCh, isLit ? palette.letterLit : palette.letter);
        }
      }
    });
    // sparkles when it lands
    if (t >= 0 && t <= 6) {
      const ch = t <= 3 ? '*' : '.';
      setCell(g, l.gx - 2, GLYPH_Y - 2, ch, palette.sparkle);
      setCell(g, l.gx + 6, GLYPH_Y - 3, ch, palette.sparkle);
      setCell(g, l.gx + 2, GLYPH_Y - 4, ch, palette.sparkle);
    }
  }

  // Stepladder (A-frame): back rails dim, then front rails + rungs
  drawRail(g, 40, LADDER.top, 34, LADDER.bottom, palette.ladderDim);
  drawRail(g, 46, LADDER.top, 54, LADDER.bottom, palette.ladderDim);
  drawRail(g, LADDER.lTop, LADDER.top, LADDER.lBot, LADDER.bottom, palette.ladder);
  drawRail(g, LADDER.rTop, LADDER.top, LADDER.rBot, LADDER.bottom, palette.ladder);
  for (const ry of [41, 49, 57, 65, 73, 81]) {
    const p = (ry - LADDER.top) / (LADDER.bottom - LADDER.top);
    const xl = Math.round(LADDER.lTop + (LADDER.lBot - LADDER.lTop) * p);
    const xr = Math.round(LADDER.rTop + (LADDER.rBot - LADDER.rTop) * p);
    for (let x = xl + 2; x <= xr - 2; x++) setCell(g, x, ry, '#', palette.rung);
  }

  // The avatar
  const pig = getPig(frame, keyframes, letters);
  if (pig) {
    const cycle = Math.floor(frame / (pig.pose === 'run' ? 3 : 5)) % 2 === 0;
    if (pig.pose === 'front') {
      const rows = pig.moving ? (cycle ? PIG_FRONT_A : PIG_FRONT_B) : PIG_FRONT_A;
      drawSprite(g, pig.x, pig.y, rows, pigPalette);
    } else {
      const rows = pig.moving ? (cycle ? PIG_WALK_A : PIG_WALK_B) : PIG_WALK_A;
      drawSprite(g, pig.x, pig.y, rows, pigPalette, pig.flip);
    }
  }
};

export const AsciiMarquee: React.FC<AsciiMarqueeProps> = ({
  projectName,
  primaryColor,
  secondaryColor,
  accentColor,
  nowShowingText = 'N O W  S H O W I N G',
  nowShowingLitColor = '#f5f5f0',
  backgroundColor = '#0A0A0A',
  avatarColor,
  letterStyle = 'dot',
  signStyle = 'text',
  bulbStyle = 'static',
}) => {
  const frame = useCurrentFrame();

  // Variants derive from primaryColor when not given, so a new theme can
  // get a reasonable look from just a project name and one brand color.
  const resolvedSecondary = secondaryColor ?? `color-mix(in srgb, ${primaryColor} 65%, white)`;
  const resolvedAccent = accentColor ?? `color-mix(in srgb, ${primaryColor} 20%, white)`;
  const resolvedAvatar = avatarColor ?? primaryColor;

  const palette = buildPalette({
    primaryColor,
    secondaryColor: resolvedSecondary,
    accentColor: resolvedAccent,
    backgroundColor,
    avatarColor: resolvedAvatar,
    nowShowingLitColor,
  });

  const pigPalette: Palette = {
    b: { ch: '@', color: palette.body },
    s: { ch: '#', color: palette.snout },
    o: { ch: 'o', color: palette.body }, // tail nub / ears
    e: { ch: 'o', color: palette.darkPx }, // eye
  };

  const letters = buildLetters(projectName);
  const keyframes = buildKeyframes(letters);

  const lit = litAmount(frame);
  const fadeIn = interpolate(frame, [0, 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const g = makeGrid();
  drawScene(g, frame, {
    palette,
    letters,
    keyframes,
    nowShowingText,
    pigPalette,
    letterStyle,
    signStyle,
    bulbStyle,
  });

  const cells: React.ReactNode[] = [];
  g.forEach((cell, i) => {
    if (!cell || cell.ch === ' ') return;
    const x = i % COLS;
    const y = (i / COLS) | 0;
    if (cell.ch === '█') {
      // Solid marquee pixel: filled cell + soft halo, like a lit sign bulb
      cells.push(
        <span
          key={i}
          style={{
            position: 'absolute',
            left: x * CELL,
            top: y * CELL,
            width: CELL,
            height: CELL,
            backgroundColor: cell.color,
            boxShadow: `0 0 ${CELL / 2}px ${cell.color}`,
          }}
        />,
      );
      return;
    }
    cells.push(
      <span
        key={i}
        style={{
          position: 'absolute',
          left: x * CELL,
          top: y * CELL,
          width: CELL,
          height: CELL,
          lineHeight: `${CELL}px`,
          textAlign: 'center',
          fontSize: CELL + 3,
          color: cell.color,
        }}
      >
        {cell.ch}
      </span>,
    );
  });

  const glowOpacity = lit * interpolate(frame, [LIGHT_ON, LIGHT_ON + 16], [0.45, 0.6], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ backgroundColor: palette.bg }}>
      {/* bloom behind the lit marquee */}
      <div
        style={{
          position: 'absolute',
          left: (MARQUEE.x0 - 1) * CELL,
          top: (MARQUEE.y0 - 1) * CELL,
          width: (MARQUEE.x1 - MARQUEE.x0 + 3) * CELL,
          height: (MARQUEE.y1 - MARQUEE.y0 + 3) * CELL,
          background: resolvedAccent,
          borderRadius: 70,
          filter: 'blur(45px)',
          opacity: glowOpacity,
        }}
      />
      {/* the NOW SHOWING sign stays a dark box against the glow */}
      <div
        style={{
          position: 'absolute',
          left: SIGN.x0 * CELL,
          top: SIGN.y0 * CELL,
          width: (SIGN.x1 - SIGN.x0 + 1) * CELL,
          height: (SIGN.y1 - SIGN.y0 + 1) * CELL,
          background: palette.bg,
          borderRadius: 24,
          opacity: lit * 0.9,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          fontFamily: 'Menlo, Consolas, "Courier New", monospace',
          fontWeight: 700,
          opacity: fadeIn,
        }}
      >
        {cells}
      </div>
      <Audio src={staticFile('soundtrack.m4a')} />
    </AbsoluteFill>
  );
};
