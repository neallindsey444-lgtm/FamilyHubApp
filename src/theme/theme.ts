import { useColorScheme } from 'react-native';
import { useStore } from '../data/store';

export const ACCENTS = [
  { hex: '#1F6F64', name: 'Teal' },
  { hex: '#3446C8', name: 'Indigo' },
  { hex: '#B4421F', name: 'Terracotta' },
  { hex: '#7A3FB8', name: 'Violet' },
  { hex: '#B0306A', name: 'Raspberry' },
  { hex: '#3F3D42', name: 'Graphite' },
];

/** Personal colours offered to family members (text colour + light tint). */
export const MEMBER_COLORS = [
  { color: '#B4421F', tint: '#FDE6DE' },
  { color: '#1F55B0', tint: '#E1ECFD' },
  { color: '#5B32C9', tint: '#EDE7FE' },
  { color: '#0B6B47', tint: '#DDF5EA' },
  { color: '#9A5B00', tint: '#FDF0DC' },
  { color: '#B0306A', tint: '#FBE3EE' },
];

export type ThemeMode = 'light' | 'dark' | 'auto';
export type TextSize = 'small' | 'default' | 'large';

export interface Palette {
  dark: boolean;
  bg: string;
  surface: string;
  line: string;
  divider: string;
  ink: string;
  sub: string;
  segment: string;
  field: string;
  accent: string;
  onAccent: string;
  /** Accent for text and outlines: lightened in dark mode so it stays readable. */
  accentText: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  scale: number;
}

const LIGHT = {
  bg: '#F6F4F0', surface: '#FFFFFF', line: '#E7E3DC', divider: '#EFECE6', ink: '#1C1B1F',
  sub: '#5C5A60', segment: '#ECE9E3', field: '#FAF9F6', danger: '#B42318', dangerSoft: '#FEF1EF', warn: '#8A4B00',
};
const DARK = {
  bg: '#141316', surface: '#1F1E22', line: '#2E2C32', divider: '#2A282E', ink: '#F2F0EC',
  sub: '#A9A5AE', segment: '#2A282E', field: '#18171A', danger: '#FF8A7A', dangerSoft: '#3A1D1A', warn: '#F0B35A',
};

/** Mixes a hex colour with white (amount 0–1) for soft accent backgrounds. */
function tintOf(hex: string, amount: number, base: string): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = p(hex);
  const [br, bgc, bb] = p(base);
  const mix = (c: number, w: number) => Math.round(c * amount + w * (1 - amount)).toString(16).padStart(2, '0');
  return `#${mix(r, br)}${mix(g, bgc)}${mix(b, bb)}`;
}

export function usePalette(): Palette {
  const system = useColorScheme();
  const { accent, mode, textSize } = useStore((s) => s.settings);
  const dark = mode === 'dark' || (mode === 'auto' && system === 'dark');
  const base = dark ? DARK : LIGHT;
  return {
    dark,
    ...base,
    accent,
    onAccent: '#FFFFFF',
    accentText: dark ? tintOf(accent, 0.45, '#FFFFFF') : accent,
    accentSoft: tintOf(accent, dark ? 0.28 : 0.1, base.surface),
    scale: textSize === 'small' ? 0.9 : textSize === 'large' ? 1.15 : 1,
  };
}
