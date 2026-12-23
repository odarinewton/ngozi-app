import { Lab, labToLin } from './color';
import { CARD_MEASURED } from './cardMeasured';
export type Kind = 'white' | 'grey' | 'colour';
export type Patch = { id: string; kind: Kind; x: number; y: number; lab: Lab };

/** Rangi card v0.1 geometry in millimetres, origin top-left, x right, y down. */
export const CARD = {
  w: 90, h: 125,
  fid: { size: 7, centers: [[6.5, 6.5], [83.5, 6.5], [83.5, 118.5], [6.5, 118.5]] as [number, number][] }, // TL, TR, BR, BL
  patch: 8, roi: 4.2,
  window: { x: 45, y: 75, r: 14, roi: 10 },
};
const GREY_L = [95, 82, 70, 58, 48, 40, 33, 26, 18];
const COL_L = [85, 74, 62, 50, 38, 26];
const FAMILIES: [string, number, number][] = [['rose', 17, 11], ['neutral', 13, 15], ['olive', 8, 19], ['golden', 11, 25]];
const COL_X = [12.5, 25.5, 38.5, 51.5, 64.5, 77.5];
const FAM_Y = [33, 42, 100, 109];

function build(): Patch[] {
  const out: Patch[] = [];
  [[17, 6.5], [73, 6.5], [17, 118.5], [73, 118.5]].forEach(([x, y], i) => out.push({ id: 'W' + (i + 1), kind: 'white', x, y, lab: [96, 0, 0] }));
  GREY_L.forEach((L, i) => out.push({ id: 'G' + (i + 1), kind: 'grey', x: 9 + 9 * i, y: 22, lab: [L, 0, 0] }));
  FAMILIES.forEach(([name, a, b], r) => COL_L.forEach((L, c) => out.push({ id: `C-${name}-${L}`, kind: 'colour', x: COL_X[c], y: FAM_Y[r], lab: [L, a, b] })));
  return out.map(p => (CARD_MEASURED[p.id] ? { ...p, lab: CARD_MEASURED[p.id] } : p));
}
export const PATCHES: Patch[] = build();
/** Nominal designs can lie outside sRGB; those cannot be printed faithfully and must be replaced by measured values. */
export const outOfGamut = (p: Patch) => labToLin(p.lab).some(v => v < -0.002 || v > 1.002);
