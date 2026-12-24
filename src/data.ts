import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lab } from './vision/color';
import { Analysis } from './vision/analyze';
import { CARD_VERSION } from './vision/cardMeasured';

export type Mode = 'skin' | 'match' | 'makeup';
export type Exposure = { t?: number; iso?: number };
/** One stored measurement. Matches the data dictionary: no images, no landmarks, no names. */
export type Measurement = {
  v: 1; source?: 'card' | 'estimate'; pid: string; date: string; site: string; mode: Mode; lab: Lab; mi: number; ita: number; calErr: number; sdL: number; conf: string; issues: string[];
  evenness?: number; deltaEBaseline?: number; device: string; exposure?: Exposure; patchRaw: [string, number, number, number][]; skinRaw: [number, number, number]; cardVersion: string;
};
export type Consent = { pid: string; ver: number; date: string };
export type Data = { consent: Consent | null; records: Measurement[]; baselines: Record<string, Lab> };

/** Set to your append-only collection endpoint (Apps Script web app or a small VPS service). Empty = results stay on the phone. */
export const ENDPOINT = '';
export const CONSENT_VERSION = 1;
const K = { consent: 'ngozi.consent', records: 'ngozi.records', base: 'ngozi.baselines', queue: 'ngozi.queue' };
const get = async <T,>(k: string, d: T): Promise<T> => { try { const v = await AsyncStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const put = (k: string, v: unknown) => AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {});

export const loadData = async (): Promise<Data> => ({ consent: await get<Consent | null>(K.consent, null), records: await get<Measurement[]>(K.records, []), baselines: await get<Record<string, Lab>>(K.base, {}) });

// Study codes: "NGZ-" + 5 Crockford base-32 characters + 1 check character. A check character catches typos only; it is NOT access control.
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const check = (body: string) => ALPHA[[...body].reduce((a, c, i) => a + (i + 1) * Math.max(0, ALPHA.indexOf(c)), 0) % 32];
export const makeCode = (body5: string) => `NGZ-${body5}${check(body5)}`;
export const validCode = (c: string) => { const m = /^NGZ-([0-9A-HJKMNP-TV-Z]{5})([0-9A-HJKMNP-TV-Z])$/.exec(c.trim().toUpperCase()); return !!m && check(m[1]) === m[2]; };

export const isGuest = (pid: string) => pid.startsWith('G');
/** Guests have no study code: their results never leave the phone. */
export async function saveConsent(guest = false): Promise<Consent> {
  const c: Consent = { pid: (guest ? 'G' : 'P') + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3), ver: CONSENT_VERSION, date: new Date().toISOString().slice(0, 10) };
  await put(K.consent, c); return c;
}
export function buildRecord(an: Analysis, mode: Mode, site: string, pid: string, device: string, exposure?: Exposure, baseline?: Lab, dE?: number): Measurement {
  return { v: 1, pid, date: new Date().toISOString().slice(0, 10), site, mode, lab: an.lab!, mi: an.mi!, ita: an.ita!, calErr: an.calErr!, sdL: an.sdL!, conf: an.conf!, issues: an.issues, evenness: an.evenness, deltaEBaseline: dE, device, exposure, patchRaw: an.patchRaw!, skinRaw: an.skinRaw!, cardVersion: CARD_VERSION };
}
export async function addRecord(d: Data, rec: Measurement, asBaseline: boolean): Promise<Data> {
  const records = [rec, ...d.records].slice(0, 300), baselines = asBaseline ? { ...d.baselines, [rec.site]: rec.lab } : d.baselines;
  await put(K.records, records); await put(K.base, baselines);
  // Only calibrated readings from enrolled participants are ever uploaded.
  if (!isGuest(rec.pid) && rec.source !== 'estimate') { const q = await get<Measurement[]>(K.queue, []); await put(K.queue, [...q, rec]); flush(); }
  return { ...d, records, baselines };
}
/** Append-only upload with retry. The server never receives images: only Measurement objects. */
export async function flush() {
  if (!ENDPOINT) return;
  const q = await get<Measurement[]>(K.queue, []), left: Measurement[] = [];
  for (const r of q) { try { const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(r) }); if (!res.ok) left.push(r); } catch { left.push(r); } }
  await put(K.queue, left);
}
