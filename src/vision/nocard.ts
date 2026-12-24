// Estimate mode: no card, so NO colour calibration. Absolute colour is approximate; comparing two spots in ONE photo is far more reliable.
import { Lab, RGB, byteToLin, deltaE00, linToLab } from './color';
import { Img, Issue } from './analyze';

export type Spot = { lab: Lab; evenness: number };
export type Estimate = { ok: boolean; issues: Issue[]; spots: Spot[]; dE?: number };
/** Guide circles as fractions of the preview: centre x, centre y, radius (of width). Must match the on-screen guide. */
export const SPOTS = { single: [[0.5, 0.5, 0.17]], pair: [[0.3, 0.5, 0.13], [0.7, 0.5, 0.13]] } as const;

export function estimate(img: Img, kind: 'single' | 'pair'): Estimate {
  const issues = new Set<Issue>();
  const spots: Spot[] = SPOTS[kind].map(([fx, fy, fr]) => {
    const cx = fx * img.w, cy = fy * img.h, r = fr * img.w, px: { l: number; c: RGB; u: number; v: number }[] = [];
    let glare = 0;
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(img.h - 1, Math.ceil(cy + r)); y++) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(img.w - 1, Math.ceil(cx + r)); x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 > r * r) continue;
      const i = (y * img.w + x) * 4, R = img.data[i], G = img.data[i + 1], B = img.data[i + 2]; if (Math.min(R, G, B) >= 250) glare++;
      px.push({ l: 0.2126 * R + 0.7152 * G + 0.0722 * B, c: [byteToLin(R), byteToLin(G), byteToLin(B)], u: (x - cx) / r, v: (y - cy) / r });
    }
    px.sort((a, b) => a.l - b.l);
    const keep = px.slice(Math.floor(px.length * 0.05), Math.ceil(px.length * 0.9));
    const mean = (a: typeof px): RGB => { const m: RGB = [0, 0, 0]; a.forEach(p => { m[0] += p.c[0]; m[1] += p.c[1]; m[2] += p.c[2]; }); return m.map(v => v / a.length) as RGB; };
    const raw = keep.reduce((a, p) => a + p.l, 0) / keep.length;
    if (glare / px.length > 0.02) issues.add('GLARE');
    if (raw < 30) issues.add('SKIN_DARK_RAW');
    if (raw > 235) issues.add('CLIP_LIGHT');
    const bl: number[] = [];
    for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) { const s = keep.filter(p => Math.floor(((p.u + 1) / 2) * 3) === gx && Math.floor(((p.v + 1) / 2) * 3) === gy); if (s.length > 60) bl.push(linToLab(mean(s))[0]); }
    const m = bl.reduce((a, v) => a + v, 0) / (bl.length || 1);
    return { lab: linToLab(mean(keep)), evenness: Math.sqrt(bl.reduce((a, v) => a + (v - m) ** 2, 0) / (bl.length || 1)) };
  });
  const list = [...issues];
  return { ok: !list.includes('GLARE') && !list.includes('CLIP_LIGHT'), issues: list, spots, dE: kind === 'pair' ? deltaE00(spots[0].lab, spots[1].lab) : undefined };
}
