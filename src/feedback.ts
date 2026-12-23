import * as Haptics from 'expo-haptics';
import { createAudioPlayer } from 'expo-audio';
import { getSettings } from './store';

const S: Record<string, any> = {
  tap: require('../assets/sounds/tap.wav'), tick: require('../assets/sounds/tick.wav'), open: require('../assets/sounds/open.wav'),
  commit: require('../assets/sounds/commit.wav'), confirm: require('../assets/sounds/confirm.wav'), reveal: require('../assets/sounds/reveal.wav'), retry: require('../assets/sounds/retry.wav'),
  c1: require('../assets/sounds/c1.wav'), c2: require('../assets/sounds/c2.wav'), c3: require('../assets/sounds/c3.wav'),
  t0: require('../assets/sounds/t0.wav'), t1: require('../assets/sounds/t1.wav'), t2: require('../assets/sounds/t2.wav'), t3: require('../assets/sounds/t3.wav'), t4: require('../assets/sounds/t4.wav'),
  t5: require('../assets/sounds/t5.wav'), t6: require('../assets/sounds/t6.wav'), t7: require('../assets/sounds/t7.wav'), t8: require('../assets/sounds/t8.wav'), t9: require('../assets/sounds/t9.wav'),
};
const cache: Record<string, ReturnType<typeof createAudioPlayer>> = {};
function play(k: string) {
  const lv = getSettings().sound; if (!lv) return;
  try { const p = (cache[k] ??= createAudioPlayer(S[k])); p.volume = lv === 1 ? 0.45 : 1; p.seekTo(0); p.play(); } catch {}
}

const IMP = Haptics.ImpactFeedbackStyle;
function imp(style: Haptics.ImpactFeedbackStyle) {
  const lv = getSettings().haptics; if (!lv) return;
  const st = lv === 1 ? (style === IMP.Light || style === IMP.Soft ? IMP.Soft : IMP.Light) : style;
  try { Haptics.impactAsync(st).catch(() => {}); } catch {}
}
function sel() { if (getSettings().haptics) try { Haptics.selectionAsync().catch(() => {}); } catch {} }
function ok() {
  const lv = getSettings().haptics; if (!lv) return;
  try { (lv === 1 ? Haptics.impactAsync(IMP.Medium) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)).catch(() => {}); } catch {}
}
const seq = (steps: [number, () => void][]) => steps.forEach(([d, f]) => setTimeout(f, d));

export type Pt = { x: number; y: number };
type VEv = { kind: 'ripple' | 'sparkle'; x: number; y: number };
const vsubs = new Set<(e: VEv) => void>();
const vis = (kind: VEv['kind'], p?: Pt) => { if (p) vsubs.forEach(f => f({ kind, ...p })); };

export const fx = {
  onVisual: (cb: (e: VEv) => void) => { vsubs.add(cb); return () => { vsubs.delete(cb); }; },
  tap: () => { imp(IMP.Soft); play('tap'); },
  tick: () => { sel(); play('tick'); },
  tone: (i: number) => { sel(); play('t' + i); },
  open: () => { imp(IMP.Soft); play('open'); },
  press: (p?: Pt) => { imp(IMP.Medium); play('tap'); vis('ripple', p); },
  commit: (p?: Pt) => { seq([[0, () => imp(IMP.Medium)], [70, () => imp(IMP.Soft)]]); play('commit'); vis('ripple', p); },
  count: (n: number) => { imp(IMP.Light); play('c' + n); },
  confirm: (p?: Pt) => { ok(); play('confirm'); vis('ripple', p); },
  reveal: (p?: Pt) => {
    seq([[0, () => imp(IMP.Soft)], [60, () => imp(IMP.Soft)], [120, () => imp(IMP.Light)], [200, () => imp(IMP.Medium)], [330, ok]]);
    play('reveal'); vis('sparkle', p); vis('ripple', p);
  },
  retry: () => { seq([[0, () => imp(IMP.Light)], [110, () => imp(IMP.Soft)]]); play('retry'); },
};
