import { CameraView } from 'expo-camera';
import { SaveFormat, manipulateAsync } from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { Analysis, Img, analyze } from './analyze';
import { decodeBase64Jpeg, rotate90 } from './jpeg';
import { Estimate, estimate } from './nocard';
import { Exposure } from '../data';

/** Take a photo, hand the decoded pixels to `use`, and delete every temporary file before returning (also on error). */
async function shot<T>(cam: CameraView, use: (img: Img) => T): Promise<{ out: T; exposure?: Exposure }> {
  const uris: string[] = [];
  try {
    const pic = await cam.takePictureAsync({ quality: 0.9, exif: true, shutterSound: false }); if (!pic) throw new Error('no picture');
    uris.push(pic.uri);
    const small = await manipulateAsync(pic.uri, [{ resize: { width: 900 } }], { compress: 0.92, format: SaveFormat.JPEG, base64: true });
    uris.push(small.uri);
    const ex: any = pic.exif ?? {};
    return { out: use(decodeBase64Jpeg(small.base64 ?? '')), exposure: { t: ex.ExposureTime, iso: Array.isArray(ex.ISOSpeedRatings) ? ex.ISOSpeedRatings[0] : ex.ISOSpeedRatings ?? ex.ISO } };
  } finally {
    for (const u of uris) { try { new File(u).delete(); } catch { /* already gone */ } }
  }
}
export async function captureAndAnalyze(cam: CameraView): Promise<{ analysis: Analysis; exposure?: Exposure }> {
  const r = await shot(cam, img => {
    let a = analyze(img);
    if (!a.lab && img.w > img.h) for (const cw of [true, false]) { a = analyze(rotate90(img, cw)); if (a.lab) break; }
    return a;
  });
  return { analysis: r.out, exposure: r.exposure };
}
export async function captureEstimate(cam: CameraView, kind: 'single' | 'pair'): Promise<{ est: Estimate; exposure?: Exposure }> {
  const r = await shot(cam, img => estimate(img.w > img.h ? rotate90(img, true) : img, kind));
  return { est: r.out, exposure: r.exposure };
}
