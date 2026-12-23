// Colour science primitives (sRGB / D65 / CIELAB / CIEDE2000). Pure TypeScript, no platform imports.
export type RGB = [number, number, number];
export type Lab = [number, number, number];
const WP: RGB = [0.95047, 1.0, 1.08883];
const EPS = 216 / 24389, KAP = 24389 / 27;

export const byteToLin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export const linToUnit = (l: number) => { const c = Math.min(1, Math.max(0, l)); return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; };
export const linToByte = (l: number) => Math.round(linToUnit(l) * 255);
export const linToXyz = ([r, g, b]: RGB): RGB => [0.4124564 * r + 0.3575761 * g + 0.1804375 * b, 0.2126729 * r + 0.7151522 * g + 0.072175 * b, 0.0193339 * r + 0.119192 * g + 0.9503041 * b];
export const xyzToLin = ([x, y, z]: RGB): RGB => [3.2404542 * x - 1.5371385 * y - 0.4985314 * z, -0.969266 * x + 1.8760108 * y + 0.041556 * z, 0.0556434 * x - 0.2040259 * y + 1.0572252 * z];
const f = (t: number) => (t > EPS ? Math.cbrt(t) : (KAP * t + 16) / 116);
const finv = (t: number) => (t * t * t > EPS ? t * t * t : (116 * t - 16) / KAP);
export function xyzToLab([x, y, z]: RGB): Lab {
  const fx = f(Math.max(0, x) / WP[0]), fy = f(Math.max(0, y) / WP[1]), fz = f(Math.max(0, z) / WP[2]);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}
export function labToXyz([L, a, b]: Lab): RGB {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  return [finv(fx) * WP[0], finv(fy) * WP[1], finv(fz) * WP[2]];
}
export const linToLab = (c: RGB): Lab => xyzToLab(linToXyz(c));
export const labToLin = (l: Lab): RGB => xyzToLin(labToXyz(l));
export const labToHex = (l: Lab) => '#' + labToLin(l).map(v => linToByte(v).toString(16).padStart(2, '0')).join('');
export const hexToLab = (h: string): Lab => linToLab([1, 3, 5].map(i => byteToLin(parseInt(h.slice(i, i + 2), 16))) as RGB);

/** CIEDE2000, after Sharma, Wu & Dalal (2005). */
export function deltaE00(c1: Lab, c2: Lab): number {
  const [L1, a1, b1] = c1, [L2, a2, b2] = c2, rad = Math.PI / 180, p7 = 25 ** 7;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + p7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const hp = (b: number, a: number) => { if (b === 0 && a === 0) return 0; const h = Math.atan2(b, a) / rad; return h < 0 ? h + 360 : h; };
  const h1p = hp(b1, a1p), h2p = hp(b2, a2p);
  const dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0; if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * rad) / 2);
  const Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p;
  if (C1p * C2p !== 0) hbp = Math.abs(h1p - h2p) <= 180 ? (h1p + h2p) / 2 : (h1p + h2p + (h1p + h2p < 360 ? 360 : -360)) / 2;
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hbp - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + p7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2), Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

// Indices as defined in Kang (2025), eqs. 9-11. MI and ITA use L* and b*; "redness" is reported as a* (see Chapter 5 of the dissertation).
export const melaninIndex = (L: number) => 100 * Math.log10(100 / Math.max(L, 1));
export const ita = (L: number, b: number) => (Math.atan((L - 50) / (Math.abs(b) < 1e-6 ? 1e-6 : b)) * 180) / Math.PI;
export const hueAngle = ([, a, b]: Lab) => { const h = (Math.atan2(b, a) * 180) / Math.PI; return h < 0 ? h + 360 : h; };
