import * as jpeg from 'jpeg-js';
import { toByteArray } from 'base64-js';
import { Img } from './analyze';
export function decodeBase64Jpeg(b64: string): Img {
  const r = jpeg.decode(toByteArray(b64), { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 512 });
  return { w: r.width, h: r.height, data: r.data as Uint8Array };
}
export function rotate90(img: Img, cw: boolean): Img {
  const { w, h } = img, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = cw ? h - 1 - y : y, ny = cw ? x : w - 1 - x, o = (ny * h + nx) * 4, i = (y * w + x) * 4; out[o] = img.data[i]; out[o + 1] = img.data[i + 1]; out[o + 2] = img.data[i + 2]; out[o + 3] = 255; }
  return { w: h, h: w, data: out };
}
