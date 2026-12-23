import { Lab, RGB, byteToLin, deltaE00, hueAngle, ita, labToLin, linToLab, melaninIndex } from './color';
import { CARD, PATCHES, Patch } from './card';
import { H, Pt, homography, solveLinear, warp } from './geometry';

export type Img = { w: number; h: number; data: Uint8ClampedArray | Uint8Array };
export type Issue = 'CARD_NOT_FOUND' | 'SKEW' | 'ILLUM_UNEVEN' | 'GLARE' | 'CLIP_DARK' | 'CLIP_LIGHT' | 'FIT_POOR' | 'SKIN_DARK_RAW';
export const HARD: Issue[] = ['CARD_NOT_FOUND', 'GLARE', 'FIT_POOR', 'CLIP_LIGHT'];
export type Analysis = {
  ok: boolean; issues: Issue[]; hard: Issue[];
  lab?: Lab; mi?: number; ita?: number; hue?: number; calErr?: number; sdL?: number; conf?: 'high' | 'moderate' | 'low';
  evenness?: number; skew?: number; illum?: number; orientation?: string;
  patchRaw?: [string, number, number, number][]; skinRaw?: RGB; skinLinCorrected?: RGB;
};
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Frame the user aligns the card with (fractions of the image). Must match the on-screen guide. */
export function guideFrame(W: number, H_: number, frac = 0.8) {
  let fw = frac * W, fh = (fw * CARD.h) / CARD.w; if (fh > 0.92 * H_) { fh = 0.92 * H_; fw = (fh * CARD.w) / CARD.h; }
  return { x: (W - fw) / 2, y: (H_ - fh) / 2, w: fw, h: fh, s: fw / CARD.w };
}

function findBlob(img: Img, cx: number, cy: number, half: number, expectArea: number): Pt | null {
  const x0 = Math.max(0, Math.round(cx - half)), y0 = Math.max(0, Math.round(cy - half)), x1 = Math.min(img.w - 1, Math.round(cx + half)), y1 = Math.min(img.h - 1, Math.round(cy + half));
  const w = x1 - x0 + 1, h = y1 - y0 + 1; if (w < 8 || h < 8) return null;
  const L = new Float32Array(w * h); const sorted: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * img.w + x0 + x) * 4; const v = lum(img.data[i], img.data[i + 1], img.data[i + 2]); L[y * w + x] = v; sorted.push(v); }
  sorted.sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.03)], hi = sorted[Math.floor(sorted.length * 0.97)];
  if (hi - lo < 40) return null;
  const thr = lo + 0.4 * (hi - lo), mask = new Uint8Array(w * h), seen = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) mask[i] = L[i] < thr ? 1 : 0;
  let best: { c: Pt; err: number } | null = null;
  for (let s = 0; s < w * h; s++) {
    if (!mask[s] || seen[s]) continue;
    const st = [s]; seen[s] = 1; let n = 0, sx = 0, sy = 0, minx = w, maxx = 0, miny = h, maxy = 0, touch = false;
    while (st.length) {
      const p = st.pop()!, px = p % w, py = (p / w) | 0; n++; sx += px; sy += py;
      if (px < minx) minx = px; if (px > maxx) maxx = px; if (py < miny) miny = py; if (py > maxy) maxy = py;
      if (px === 0 || py === 0 || px === w - 1 || py === h - 1) touch = true;
      for (const q of [p - 1, p + 1, p - w, p + w]) { if (q < 0 || q >= w * h || seen[q] || !mask[q]) continue; if ((q === p - 1 && px === 0) || (q === p + 1 && px === w - 1)) continue; seen[q] = 1; st.push(q); }
    }
    const bw = maxx - minx + 1, bh = maxy - miny + 1, fill = n / (bw * bh), asp = bw / bh;
    if (touch || n < 0.4 * expectArea || n > 2.2 * expectArea || asp < 0.6 || asp > 1.6 || fill < 0.6) continue;
    const err = Math.abs(Math.log(n / expectArea)); if (!best || err < best.err) best = { c: [x0 + sx / n + 0.5, y0 + sy / n + 0.5], err };
  }
  return best ? best.c : null;
}
function medianRoi(img: Img, cx: number, cy: number, half: number): RGB {
  const ch: number[][] = [[], [], []]; const hx = Math.max(1, Math.round(half));
  for (let y = Math.round(cy) - hx; y <= Math.round(cy) + hx; y++) for (let x = Math.round(cx) - hx; x <= Math.round(cx) + hx; x++) {
    if (x < 0 || y < 0 || x >= img.w || y >= img.h) continue; const i = (y * img.w + x) * 4; ch[0].push(img.data[i]); ch[1].push(img.data[i + 1]); ch[2].push(img.data[i + 2]);
  }
  return ch.map(a => { a.sort((p, q) => p - q); return a.length ? a[a.length >> 1] : 0; }) as RGB;
}
function lutFrom(xs: number[], ys: number[]) {
  const idx = xs.map((_, i) => i).sort((a, b) => xs[a] - xs[b]);
  const X = [0, ...idx.map(i => xs[i])], Y0 = [0, ...idx.map(i => ys[i])];
  const blocks: { s: number; n: number }[] = []; // pool-adjacent-violators: enforce monotone non-decreasing
  Y0.forEach(y => { blocks.push({ s: y, n: 1 }); while (blocks.length > 1 && blocks[blocks.length - 2].s / blocks[blocks.length - 2].n > blocks[blocks.length - 1].s / blocks[blocks.length - 1].n) { const b = blocks.pop()!, a = blocks.pop()!; blocks.push({ s: a.s + b.s, n: a.n + b.n }); } });
  const Y: number[] = []; blocks.forEach(b => { for (let i = 0; i < b.n; i++) Y.push(b.s / b.n); });
  return (x: number) => {
    if (x <= 0) return 0;
    for (let i = 1; i < X.length; i++) if (x <= X[i]) { const d = X[i] - X[i - 1]; return d < 1e-9 ? Y[i] : Y[i - 1] + ((Y[i] - Y[i - 1]) * (x - X[i - 1])) / d; }
    const n = X.length - 1, d = X[n] - X[n - 1]; const slope = d < 1e-9 ? 1 : Math.max(0, (Y[n] - Y[n - 1]) / d); return Y[n] + slope * (x - X[n]);
  };
}
type Mat = number[][];
function fitM(A: RGB[], T: RGB[], skip = -1, lam = 1e-2): Mat {
  const rows: Mat = [];
  for (let k = 0; k < 3; k++) {
    const G = [[lam, 0, 0], [0, lam, 0], [0, 0, lam]], v = [0, 0, 0]; v[k] = lam;
    A.forEach((a, i) => { if (i === skip) return; for (let p = 0; p < 3; p++) { v[p] += a[p] * T[i][k]; for (let q = 0; q < 3; q++) G[p][q] += a[p] * a[q]; } });
    rows.push(solveLinear(G, v));
  }
  return rows;
}
const mulM = (M: Mat, c: RGB): RGB => [0, 1, 2].map(k => M[k][0] * c[0] + M[k][1] * c[1] + M[k][2] * c[2]) as RGB;

type Hyp = { name: string; order: number[] };
const HYPS: Hyp[] = [{ name: 'upright', order: [0, 1, 2, 3] }, { name: 'rotated180', order: [2, 3, 0, 1] }, { name: 'mirrored', order: [1, 0, 3, 2] }, { name: 'flipped', order: [3, 2, 1, 0] }];

function evaluate(img: Img, det: Pt[], hyp: Hyp, guide: ReturnType<typeof guideFrame>) {
  const src = hyp.order.map(i => CARD.fid.centers[i]) as Pt[]; // card mm for each detected blob
  const Hm: H = homography(src, det);
  const px = (x: number, y: number) => warp(Hm, [x, y]); const s = Math.hypot(px(1, 0)[0] - px(0, 0)[0], px(1, 0)[1] - px(0, 0)[1]);
  const half = (CARD.roi / 2) * s;
  const raw = PATCHES.map(p => { const [u, v] = px(p.x, p.y); return { p, rgb: medianRoi(img, u, v, half) }; });
  const lin = raw.map(r => r.rgb.map(byteToLin) as RGB);
  // 1. flat field: plane fit of white-patch luminance over the card
  const wi = raw.map((r, i) => (r.p.kind === 'white' ? i : -1)).filter(i => i >= 0);
  const Aw = wi.map(i => [1, raw[i].p.x / CARD.w, raw[i].p.y / CARD.h]), yw = wi.map(i => lum(...lin[i]));
  const GtG = [0, 1, 2].map(p => [0, 1, 2].map(q => Aw.reduce((a, r) => a + r[p] * r[q], 0))), Gty = [0, 1, 2].map(p => Aw.reduce((a, r, i) => a + r[p] * yw[i], 0));
  const pl = solveLinear(GtG, Gty); const plane = (x: number, y: number) => Math.max(0.05 * pl[0], pl[0] + pl[1] * (x / CARD.w) + pl[2] * (y / CARD.h));
  const corners = [[0, 0], [CARD.w, 0], [CARD.w, CARD.h], [0, CARD.h]].map(([x, y]) => plane(x, y));
  const illum = (Math.max(...corners) - Math.min(...corners)) / (pl[0] || 1e-6);
  const gainAt = (x: number, y: number) => pl[0] / plane(x, y);
  const lc = lin.map((c, i) => { const g = gainAt(raw[i].p.x, raw[i].p.y); return c.map(v => v * g) as RGB; });
  // 2. per-channel monotone tone curves from white + grey patches
  const ref = PATCHES.map(p => labToLin(p.lab));
  const ng = raw.map((r, i) => (r.p.kind !== 'colour' ? i : -1)).filter(i => i >= 0);
  const luts = [0, 1, 2].map(k => lutFrom(ng.map(i => lc[i][k]), ng.map(i => ref[i][1]))); // reference Y of neutrals
  const lv = lc.map(c => c.map((v, k) => luts[k](v)) as RGB);
  // 3. ridge-regularised 3x3 matrix on colour patches; leave-one-out error
  const ci = raw.map((r, i) => (r.p.kind === 'colour' ? i : -1)).filter(i => i >= 0);
  const A = ci.map(i => lv[i]), T = ci.map(i => ref[i]);
  const M = fitM(A, T);
  const loo = ci.map((_, j) => { const Mj = fitM(A, T, j); const pr = mulM(Mj, A[j]).map(v => Math.max(0, v)) as RGB; const lab = linToLab(pr); return { dE: deltaE00(lab, PATCHES[ci[j]].lab), dL: lab[0] - PATCHES[ci[j]].lab[0] }; });
  const calErr = loo.reduce((a, r) => a + r.dE, 0) / loo.length;
  return { Hm, s, M, luts, gainAt, calErr, loo, ci, illum, raw, px };
}

export function analyze(img: Img, opts: { frac?: number } = {}): Analysis {
  const g = guideFrame(img.w, img.h, opts.frac), issues: Issue[] = [];
  const expectArea = (CARD.fid.size * g.s) ** 2, half = 0.18 * g.w;
  const det: Pt[] = [];
  for (const [x, y] of CARD.fid.centers) { const b = findBlob(img, g.x + x * g.s, g.y + y * g.s, half, expectArea); if (!b) return { ok: false, issues: ['CARD_NOT_FOUND'], hard: ['CARD_NOT_FOUND'] }; det.push(b); }
  let best: { r: ReturnType<typeof evaluate>; hyp: Hyp } | null = null;
  for (const hyp of HYPS) { try { const r = evaluate(img, det, hyp, g); if (isFinite(r.calErr) && (!best || r.calErr < best.r.calErr)) best = { r, hyp }; } catch { /* singular hypothesis */ } }
  if (!best) return { ok: false, issues: ['CARD_NOT_FOUND'], hard: ['CARD_NOT_FOUND'] };
  const { r, hyp } = best, { Hm, s } = r;
  const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const skew = Math.max(Math.abs(dist(det[0], det[1]) / dist(det[3], det[2]) - 1), Math.abs(dist(det[0], det[3]) / dist(det[1], det[2]) - 1));
  if (skew > 0.1) issues.push('SKEW');
  if (r.illum > 0.25) issues.push('ILLUM_UNEVEN');
  const darkest = r.raw.filter(x => x.p.kind === 'grey').sort((a, b) => a.p.lab[0] - b.p.lab[0])[0].rgb, lightest = r.raw.filter(x => x.p.kind === 'white').map(x => x.rgb);
  if (Math.max(...darkest) <= 5) issues.push('CLIP_DARK');
  if (lightest.some(c => Math.max(...c) >= 252)) issues.push('CLIP_LIGHT');
  // skin window: trimmed mean of linear RGB
  const [cx, cy] = warp(Hm, [CARD.window.x, CARD.window.y]), rp = CARD.window.roi * s, px: { l: number; c: RGB; u: number; v: number }[] = [];
  let glare = 0, tot = 0;
  for (let y = Math.floor(cy - rp); y <= Math.ceil(cy + rp); y++) for (let x = Math.floor(cx - rp); x <= Math.ceil(cx + rp); x++) {
    if ((x - cx) ** 2 + (y - cy) ** 2 > rp * rp || x < 0 || y < 0 || x >= img.w || y >= img.h) continue;
    const i = (y * img.w + x) * 4, R = img.data[i], G = img.data[i + 1], B = img.data[i + 2]; tot++; if (Math.min(R, G, B) >= 250) glare++;
    px.push({ l: lum(R, G, B), c: [byteToLin(R), byteToLin(G), byteToLin(B)], u: (x - cx) / rp, v: (y - cy) / rp });
  }
  if (px.length < 200) return { ok: false, issues: ['CARD_NOT_FOUND'], hard: ['CARD_NOT_FOUND'] };
  if (glare / tot > 0.02) issues.push('GLARE');
  const srt = [...px].sort((a, b) => a.l - b.l), keep = srt.slice(Math.floor(srt.length * 0.05), Math.ceil(srt.length * 0.9));
  const mean = (arr: typeof px): RGB => { const m: RGB = [0, 0, 0]; arr.forEach(p => { m[0] += p.c[0]; m[1] += p.c[1]; m[2] += p.c[2]; }); return m.map(v => v / arr.length) as RGB; };
  const toLab = (c: RGB): Lab => { const gn = r.gainAt(CARD.window.x, CARD.window.y); const v = c.map((q, k) => r.luts[k](q * gn)) as RGB; return linToLab(mulM(r.M, v).map(q => Math.max(0, q)) as RGB); };
  const skinLin = mean(keep), lab = toLab(skinLin);
  const skinRaw = skinLin.map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055))) as RGB;
  if (lum(...skinRaw) < 28) issues.push('SKIN_DARK_RAW');
  // evenness: sd of L* over a 3x3 grid of blocks inside the window disc
  const bl: number[] = [];
  for (let gy = 0; gy < 3; gy++) for (let gx = 0; gx < 3; gx++) { const set = keep.filter(p => Math.floor(((p.u + 1) / 2) * 3) === gx && Math.floor(((p.v + 1) / 2) * 3) === gy); if (set.length > 60) bl.push(toLab(mean(set))[0]); }
  const evenness = bl.length > 3 ? Math.sqrt(bl.reduce((a, v) => a + (v - bl.reduce((q, w) => q + w, 0) / bl.length) ** 2, 0) / bl.length) : undefined;
  // uncertainty: sd of leave-one-out L* error among colour patches near the skin's lightness
  const near = r.loo.filter((_, j) => Math.abs(PATCHES[r.ci[j]].lab[0] - lab[0]) <= 15), pool = near.length >= 4 ? near : r.loo;
  const sdL = Math.sqrt(pool.reduce((a, q) => a + q.dL * q.dL, 0) / pool.length);
  if (r.calErr > 6) issues.push('FIT_POOR');
  const hard = issues.filter(i => HARD.includes(i));
  let conf: 'high' | 'moderate' | 'low' = r.calErr <= 1.5 ? 'high' : r.calErr <= 3 ? 'moderate' : 'low';
  if (issues.length && conf === 'high') conf = 'moderate';
  return {
    ok: hard.length === 0, issues, hard, lab, mi: melaninIndex(lab[0]), ita: ita(lab[0], lab[2]), hue: hueAngle(lab), calErr: r.calErr, sdL, conf, evenness, skew, illum: r.illum, orientation: hyp.name,
    patchRaw: r.raw.map(x => [x.p.id, ...x.rgb] as [string, number, number, number]), skinRaw, skinLinCorrected: labToLin(lab),
  };
}
