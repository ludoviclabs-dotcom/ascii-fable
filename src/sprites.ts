// Sprite shapes only — no colors here. Colors are theme-driven (see
// AsciiMarquee.tsx / themes.ts) since the same shapes are reused across
// different branded intros.

// Side view, facing right. Two walk poses (legs alternate).
export const PIG_WALK_A = [
  '..bbbbbbbbbo...',
  '.bbbbbbbbbbb...',
  'obbbbbbbbbbbbss',
  '.bbbbbbbbbebsss',
  '.bbbbbbbbbbbbss',
  '.bbbbbbbbbbb...',
  '..bb......bb...',
  '..bb......bb...',
];

export const PIG_WALK_B = [
  '..bbbbbbbbbo...',
  '.bbbbbbbbbbb...',
  'obbbbbbbbbbbbss',
  '.bbbbbbbbbebsss',
  '.bbbbbbbbbbbbss',
  '.bbbbbbbbbbb...',
  '...bb....bb....',
  '....bb..bb.....',
];

// Front view (climbing the ladder / descending).
export const PIG_FRONT_A = [
  '.oo......oo.',
  '.bbbbbbbbbb.',
  'bbbbbbbbbbbb',
  'bbebbbbbbebb',
  'bbbbbbbbbbbb',
  'bbbbssssbbbb',
  '.bbbbbbbbbb.',
  '..bb..bb.bb.',
];

export const PIG_FRONT_B = [
  '.oo......oo.',
  '.bbbbbbbbbb.',
  'bbbbbbbbbbbb',
  'bbebbbbbbebb',
  'bbbbbbbbbbbb',
  'bbbbssssbbbb',
  '.bbbbbbbbbb.',
  '.bb.bb..bb..',
];

// Stepped Art-Deco ziggurat "fan" pediment crowning the marquee — pure ASCII,
// matching the bulbs-only language of the marquee border. '*' marks a bulb
// position (lit by the same warm-up/twinkle system as the border, wired up
// via canopyBulbs() in AsciiMarquee.tsx); any other non-space character is a
// static decorative accent, drawn once and never animated.
export const marqueeCanopySprite = [
  '               ***               ',
  '            **** ****            ',
  '         ****       ****         ',
  '      ****             ****      ',
  '  ^****                   ****^  ',
  '****                         ****',
  '* * * * * * * * * * * * * * * * *',
];

// 5x7 pixel font for the marquee letters.
export const FONT: Record<string, string[]> = {
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  '5': ['#####', '#....', '#....', '####.', '....#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
};
