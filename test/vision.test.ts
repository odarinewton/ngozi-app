// In-silico verification of the Rangi vision pipeline. Synthetic photographs only: NO human data.
import * as jpeg from 'jpeg-js';
import { writeFileSync } from 'fs';
import { Lab, RGB, deltaE00, hexToLab, labToLin, labToHex, linToByte, linToLab, byteToLin } from '../src/vision/color';
import { CARD, PATCHES } from '../src/vision/card';
import { homography, warp } from '../src/vision/geometry';
import { analyze, guideFrame } from '../src/vision/analyze';
import { decodeBase64Jpeg } from '../src/vision/jpeg';
import { estimate } from '../src/vision/nocard';

let fails = 0; const ok = (c: boolean, m: string) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
// 1. CIEDE2000 against Sharma, Wu & Dalal (2005) test pairs 1-3
const sh: [Lab, Lab, number][] = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615], [[50, 2.8361, -74.02], [50, 0, -82.7485], 3.4412]];
sh.forEach(([a, b, e], i) => ok(Math.abs(deltaE00(a, b) - e) < 1e-3, `CIEDE2000 Sharma pair ${i + 1}: ${deltaE00(a, b).toFixed(4)} vs ${e}`));
// 2. Lab <-> linear sRGB round trip, homography exactness
const lab0: Lab = [52, 14, 20]; const rt = linToLab(labToLin(lab0)); ok(deltaE00(lab0, rt) < 1e-3, `Lab round trip dE00 ${deltaE00(lab0, rt).toExponential(1)}`);
const Hx = homography([[0, 0], [90, 0], [90, 125], [0, 125]], [[10, 20], [400, 35], [380, 600], [5, 580]]); const w = warp(Hx, [90, 125]); ok(Math.hypot(w[0] - 380, w[1] - 600) < 1e-6, 'homography maps corner exactly');

// 3. synthetic photographs
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
PATCHES.forEach(p => { const lin = labToLin(p.lab).map(v => Math.min(1, Math.max(0, v))) as RGB; p.lab = linToLab(lin); }); // "measure" the printed (gamut-clipped) card
type Cam = { name: string; gains: RGB; M: number[][]; tone: number; noise: number; exposure: number };
const I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const CAMS: Cam[] = [
  { name: 'neutral', gains: [1, 1, 1], M: I3, tone: 1, noise: 0.002, exposure: 0.9 },
  { name: 'warm light', gains: [1.2, 1, 0.78], M: [[1.05, -0.03, -0.02], [-0.02, 1.04, -0.02], [0, -0.05, 1.05]], tone: 0.95, noise: 0.003, exposure: 0.8 },
  { name: 'cool light', gains: [0.85, 1, 1.2], M: [[1.08, -0.05, -0.03], [-0.04, 1.06, -0.02], [-0.02, -0.06, 1.08]], tone: 1, noise: 0.003, exposure: 0.68 },
  { name: 'saturated ISP', gains: [1, 1, 1], M: [[1.25, -0.2, -0.05], [-0.1, 1.2, -0.1], [-0.05, -0.25, 1.3]], tone: 0.9, noise: 0.003, exposure: 0.75 },
  { name: 'strong tone curve, underexposed', gains: [1, 1, 1], M: I3, tone: 0.8, noise: 0.004, exposure: 0.45 },
  { name: 'low light, noisy', gains: [1.1, 1, 0.9], M: I3, tone: 0.95, noise: 0.01, exposure: 0.35 },
];
const SKINS: Lab[] = [[82, 6, 14], [75, 8, 15], [68, 10, 17], [60, 11, 18], [52, 12, 19], [45, 12, 20], [40, 13, 19], [35, 12, 17], [30, 11, 15], [26, 9, 13], [55, 18, 14], [50, 8, 24]];

function render(W: number, Hh: number, skin: Lab, cam: Cam, geom: { rot: number; scale: number; dx: number; dy: number; persp: number }, glare = false): { w: number; h: number; data: Uint8ClampedArray } {
  const g = guideFrame(W, Hh), cx = g.x + g.w / 2, cy = g.y + g.h / 2, co = Math.cos(geom.rot), si = Math.sin(geom.rot);
  const cardC: [number, number][] = [[0, 0], [CARD.w, 0], [CARD.w, CARD.h], [0, CARD.h]];
  const imgC = cardC.map(([u, v], i) => { const x = (u / CARD.w - 0.5) * g.w * geom.scale, y = (v / CARD.h - 0.5) * g.h * geom.scale + (i === 1 || i === 2 ? geom.persp * g.h : 0); return [cx + geom.dx * W + x * co - y * si, cy + geom.dy * Hh + x * si + y * co] as [number, number]; });
  const Hi = homography(imgC, cardC);
  const data = new Uint8ClampedArray(W * Hh * 4), lin = (l: Lab) => labToLin(l).map(v => Math.min(1, Math.max(0, v))) as RGB;
  const paper = lin([97, 0, 0]), skinL = lin(skin), ref = PATCHES.map(p => ({ p, c: lin(p.lab) }));
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const [u, v] = warp(Hi, [x, y]); let c: RGB = [0.03, 0.025, 0.02];
    if (u >= 0 && u <= CARD.w && v >= 0 && v <= CARD.h) {
      c = paper;
      if (CARD.fid.centers.some(([fx, fy]) => Math.abs(u - fx) < CARD.fid.size / 2 && Math.abs(v - fy) < CARD.fid.size / 2)) c = [0.012, 0.012, 0.012];
      else if (Math.hypot(u - CARD.window.x, v - CARD.window.y) < CARD.window.r) c = glare && Math.hypot(u - CARD.window.x - 3, v - CARD.window.y) < 5 ? [4, 4, 4] : skinL;
      else for (const r of ref) if (Math.abs(u - r.p.x) < CARD.patch / 2 && Math.abs(v - r.p.y) < CARD.patch / 2) { c = r.c; break; }
    }
    const light = cam.exposure * (1 + 0.12 * (x / W - 0.5)) * (1 - 0.06 * (y / Hh - 0.5)), i = (y * W + x) * 4;
    const s = c.map((q, k) => q * light * cam.gains[k]) as RGB, o = cam.M.map(r => r[0] * s[0] + r[1] * s[1] + r[2] * s[2]);
    o.forEach((q, k) => { const t = Math.pow(Math.min(1, Math.max(0, q)), cam.tone) + gauss() * cam.noise * Math.sqrt(Math.max(q, 0.01)); data[i + k] = linToByte(Math.min(1, Math.max(0, t))); });
    data[i + 3] = 255;
  }
  return { w: W, h: Hh, data };
}
const W = 600, Hh = 800, rows: any[] = []; let hardFails = 0;
for (const cam of CAMS) for (const skin of SKINS) {
  const geom = { rot: (rnd() - 0.5) * 0.14, scale: 0.95 + rnd() * 0.1, dx: (rnd() - 0.5) * 0.06, dy: (rnd() - 0.5) * 0.04, persp: (rnd() - 0.5) * 0.04 };
  const img = render(W, Hh, skin, cam, geom), a = analyze(img);
  if (!a.lab) { hardFails++; rows.push({ cam: cam.name, skin, ok: false, issues: a.issues }); continue; }
  // naive: what the phone "says" about the skin window, read as plain sRGB
  const g = guideFrame(W, Hh); const ax = Math.round(g.x + (CARD.window.x / CARD.w) * g.w), ay = Math.round(g.y + (CARD.window.y / CARD.h) * g.h); let sum: RGB = [0, 0, 0], n = 0;
  for (let dy = -12; dy <= 12; dy++) for (let dx = -12; dx <= 12; dx++) { const i = ((ay + dy) * W + ax + dx) * 4; sum = [sum[0] + byteToLin(img.data[i]), sum[1] + byteToLin(img.data[i + 1]), sum[2] + byteToLin(img.data[i + 2])]; n++; }
  const naive = linToLab(sum.map(v => v / n) as RGB);
  rows.push({ cam: cam.name, skin, ok: a.ok, issues: a.issues, naiveDE: deltaE00(naive, skin), corrDE: deltaE00(a.lab, skin), dL: a.lab[0] - skin[0], da: a.lab[1] - skin[1], db: a.lab[2] - skin[2], calErr: a.calErr, sdL: a.sdL, conf: a.conf, orient: a.orientation, mi: a.mi, truthMI: 100 * Math.log10(100 / skin[0]) });
  if (!a.ok) { hardFails++; console.log('HARD', cam.name, skin.join(','), a.issues.join('+')); }
}
const valid = rows.filter(r => r.corrDE !== undefined);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length, pct = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(p * xs.length))];
const byCam = CAMS.map(c => { const r = valid.filter(x => x.cam === c.name); return { cam: c.name, n: r.length, naive: mean(r.map(x => x.naiveDE)), corr: mean(r.map(x => x.corrDE)), max: Math.max(...r.map(x => x.corrDE)), calErr: mean(r.map(x => x.calErr)), meanDL: mean(r.map(x => x.dL)), meanDb: mean(r.map(x => x.db)) }; });
const bySkin = SKINS.map(s => { const r = valid.filter(x => x.skin === s); return { skin: s, naive: mean(r.map(x => x.naiveDE)), corr: mean(r.map(x => x.corrDE)), max: Math.max(...r.map(x => x.corrDE)) }; });
const all = { n: valid.length, runs: rows.length, hardFails, naiveMean: mean(valid.map(r => r.naiveDE)), corrMean: mean(valid.map(r => r.corrDE)), corrP95: pct(valid.map(r => r.corrDE), 0.95), corrMax: Math.max(...valid.map(r => r.corrDE)), under2: valid.filter(r => r.corrDE < 2).length / valid.length, calErrVsActualR: (() => { const x = valid.map(r => r.calErr), y = valid.map(r => r.corrDE), mx = mean(x), my = mean(y); return x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((a, v) => a + (v - mx) ** 2, 0) * y.reduce((a, v) => a + (v - my) ** 2, 0)); })() };
console.log(JSON.stringify(all)); byCam.forEach(c => console.log(JSON.stringify(c)));
ok(all.corrMean < 2.5 && all.naiveMean > all.corrMean * 2, `synthetic: mean dE00 naive ${all.naiveMean.toFixed(2)} -> corrected ${all.corrMean.toFixed(2)}`);
// 4. JPEG round trip, failure modes
const base = render(W, Hh, [40, 13, 19], CAMS[1], { rot: 0.03, scale: 1, dx: 0.01, dy: 0, persp: 0.01 });
const enc = jpeg.encode({ width: W, height: Hh, data: Buffer.from(base.data) }, 88); const dec = decodeBase64Jpeg(Buffer.from(enc.data).toString('base64')); const aj = analyze(dec);
ok(!!aj.lab && deltaE00(aj.lab, [40, 13, 19]) < 3, `JPEG q88 round trip: dE00 ${aj.lab ? deltaE00(aj.lab, [40, 13, 19]).toFixed(2) : 'n/a'}`);
const blank = new Uint8ClampedArray(W * Hh * 4).fill(120); ok(analyze({ w: W, h: Hh, data: blank }).issues.includes('CARD_NOT_FOUND'), 'blank frame -> CARD_NOT_FOUND');
ok(analyze(render(W, Hh, [40, 13, 19], CAMS[0], { rot: 0, scale: 1, dx: 0, dy: 0, persp: 0 }, true)).issues.includes('GLARE'), 'specular patch in window -> GLARE');
// 5. no-card estimate mode
const two = (l: number[], r: number[]) => { const data = new Uint8ClampedArray(300 * 400 * 4).fill(255); for (let y = 0; y < 400; y++) for (let x = 0; x < 300; x++) data.set(x < 150 ? l : r, (y * 300 + x) * 4); return { w: 300, h: 400, data }; };
ok((estimate(two([120, 80, 60], [120, 80, 60]), 'pair').dE ?? 9) < 0.01, 'no card: identical spots -> dE 0');
ok((estimate(two([120, 80, 60], [170, 125, 100]), 'pair').dE ?? 0) > 6, 'no card: different spots -> not a match');
ok(estimate(two([12, 9, 8], [12, 9, 8]), 'single').issues.includes('SKIN_DARK_RAW'), 'no card: dim photo flagged');
ok(!estimate(two([255, 255, 255], [255, 255, 255]), 'single').ok, 'no card: blown-out photo rejected');
writeFileSync('/tmp/eval.json', JSON.stringify({ all, byCam, bySkin, rows, spec: { CARD, patches: PATCHES.map(p => ({ id: p.id, kind: p.kind, x: p.x, y: p.y, lab: p.lab, hex: labToHex(p.lab) })) } }, null, 1));
console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
