import type { AsciiMarqueeProps } from './AsciiMarquee';

// Reproduces the original "FABLE 5" look exactly, so the pre-existing
// AsciiMarquee composition keeps rendering unchanged now that its colors
// are prop-driven instead of hardcoded.
export const fableTheme: AsciiMarqueeProps = {
  projectName: 'FABLE 5',
  primaryColor: '#d0524c',
  secondaryColor: '#c53f38',
  accentColor: '#f2e6c8',
  backgroundColor: '#131110',
  avatarColor: '#ce7b5b',
  nowShowingText: 'N O W  S H O W I N G',
  nowShowingLitColor: '#dfa04e',
  letterStyle: 'dot',
  signStyle: 'text',
  bulbStyle: 'static',
};

export const probantTheme: AsciiMarqueeProps = {
  projectName: 'PROBANT',
  primaryColor: '#0EA5E9',
  secondaryColor: '#38BDF8',
  accentColor: '#E0F2FE',
  backgroundColor: '#0A0A0A',
  // avatarColor omitted on purpose: falls back to primaryColor so the
  // avatar reads in the brand color, per the PROBANT brief.
  letterStyle: 'block',
  signStyle: 'canopy',
  bulbStyle: 'warmup',
};
