import React, { useEffect, useRef, useState } from 'react';
import { Dimensions, Pressable, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassButton, GlassCard } from '../components/Glass';
import { Orb } from '../components/Orb';
import { fx } from '../feedback';
import { CARD } from '../vision/card';
import { Analysis, guideFrame } from '../vision/analyze';
import { captureAndAnalyze, captureEstimate } from '../vision/capture';
import { Estimate, SPOTS } from '../vision/nocard';
import { Exposure, Mode } from '../data';
import { FONT, INK, MUTED, TONES } from '../theme';

export const SITES = ['Inner forearm', 'Cheek', 'Jawline'];
const TITLE: Record<Mode, string> = { skin: 'Skin check', match: 'Shade match', makeup: 'Makeup check' };

export function Capture({ mode, site, card, onCard, onSite, onResult, onEstimate, onClose }: { mode: Mode; site: string; card: boolean; onCard: (c: boolean) => void; onSite: (s: string) => void; onResult: (a: Analysis, e?: Exposure) => void; onEstimate: (r: Estimate, e?: Exposure) => void; onClose: () => void }) {
  const kind = mode === 'makeup' ? 'pair' : 'single';
  const insets = useSafeAreaInsets();
  const [perm, ask] = useCameraPermissions();
  const cam = useRef<CameraView>(null), timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [facing, setFacing] = useState<'back' | 'front'>('back');
  const [n, setN] = useState<number | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const win = Dimensions.get('window'), pw = Math.min(win.width - 32, ((win.height - 330) * 3) / 4), ph = (pw * 4) / 3, g = guideFrame(pw, ph);

  async function shoot() {
    if (busy || !cam.current) return;
    setBusy(true); setErr(false); fx.press(); await new Promise(r => setTimeout(r, 80));
    try {
      if (card) { const r = await captureAndAnalyze(cam.current); setBusy(false); onResult(r.analysis, r.exposure); }
      else { const r = await captureEstimate(cam.current, kind); setBusy(false); onEstimate(r.est, r.exposure); }
    } catch { setBusy(false); setErr(true); fx.retry(); }
  }
  function start() {
    if (busy || n !== null) return;
    let c = 3; setN(3); fx.count(3);
    timer.current = setInterval(() => { c -= 1; if (c <= 0) { clearInterval(timer.current!); setN(null); shoot(); } else { setN(c); fx.count(c); } }, 1000);
  }
  if (!perm) return null;
  if (!perm.granted) return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 28 }}>
      <GlassCard radius={30} intensity={55} style={{ padding: 24 }}>
        <Text style={{ fontFamily: FONT.light, fontSize: 28, color: INK }}>Camera access</Text>
        <Text style={{ fontFamily: FONT.regular, fontSize: 16, lineHeight: 23, color: MUTED, marginTop: 8, marginBottom: 18 }}>Ngozi needs the camera to read your card. Photos are analysed on your phone and deleted straight away.</Text>
        <GlassButton primary label="Allow camera" onPress={() => { fx.confirm(); ask(); }} />
      </GlassCard>
    </View>
  );
  const box = (x: number, y: number, w: number, h: number, r = 4) => ({ position: 'absolute' as const, left: g.x + x * g.s, top: g.y + y * g.s, width: w * g.s, height: h * g.s, borderRadius: r * g.s, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)' });
  return (
    <View style={{ flex: 1, paddingTop: insets.top + 8, alignItems: 'center' }}>
      <View style={{ width: pw, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close"><GlassCard radius={22} intensity={35} live={false} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.medium, fontSize: 20, color: INK }}>×</Text></GlassCard></Pressable>
        <Text style={{ fontFamily: FONT.medium, fontSize: 17, color: INK }}>{TITLE[mode]}</Text>
        <Pressable onPress={() => { fx.tick(); setFacing(f => (f === 'back' ? 'front' : 'back')); }} accessibilityRole="button"><GlassCard radius={22} intensity={35} live={false} style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 14, color: INK }}>{facing === 'back' ? 'Rear' : 'Front'}</Text></GlassCard></Pressable>
      </View>
      <View style={{ flexDirection: 'row', width: pw, padding: 4, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.6)', marginBottom: 10 }}>
        {([[false, 'No card'], [true, 'With card']] as const).map(([v, t]) => <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: card === v }} onPress={() => { fx.tick(); onCard(v); }} style={{ flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: card === v ? INK : 'transparent' }}><Text style={{ fontFamily: FONT.medium, fontSize: 14, color: card === v ? '#fff' : INK }}>{t}</Text></Pressable>)}
      </View>
      <View style={{ width: pw, height: ph, borderRadius: 28, overflow: 'hidden', backgroundColor: '#111' }}>
        <CameraView ref={cam} style={{ width: pw, height: ph }} facing={facing} animateShutter={false} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: pw, height: ph }}>
          {!card && SPOTS[kind].map(([x, y, r], i) => <View key={i} style={{ position: 'absolute', left: (x - r) * pw, top: y * ph - r * pw, width: 2 * r * pw, alignItems: 'center' }}><View style={{ width: 2 * r * pw, height: 2 * r * pw, borderRadius: r * pw, borderWidth: 2.5, borderColor: '#fff' }} />{kind === 'pair' && <Text style={{ fontFamily: FONT.medium, fontSize: 14, color: '#fff', marginTop: 8, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6 }}>{i ? 'Foundation' : 'Bare skin'}</Text>}</View>)}
          {card && <><View style={{ ...box(0, 0, CARD.w, CARD.h, 5), borderStyle: 'dashed' }} />
          {CARD.fid.centers.map(([x, y], i) => <View key={i} style={box(x - CARD.fid.size / 2, y - CARD.fid.size / 2, CARD.fid.size, CARD.fid.size, 1)} />)}
          <View style={{ ...box(CARD.window.x - CARD.window.r, CARD.window.y - CARD.window.r, CARD.window.r * 2, CARD.window.r * 2, CARD.window.r), borderStyle: 'dashed' }} /></>}
          <View style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' }}><GlassCard radius={18} intensity={30} live={false} tint="rgba(24,16,12,0.42)" style={{ paddingHorizontal: 14, height: 36, justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 13, color: '#fff' }}>{card ? 'Match the card’s black squares to the boxes. No flash.' : kind === 'pair' ? 'One circle on bare skin, one on foundation.' : 'Fill the circle with skin. No flash.'}</Text></GlassCard></View>
          {n !== null && <View style={{ ...({ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 } as const), alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.light, fontSize: 120, color: '#fff', textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 12 }}>{n}</Text></View>}
          {busy && <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(20,14,10,0.55)', alignItems: 'center', justifyContent: 'center', gap: 14 }}><Orb size={72} color={TONES[6]} shadow={false} /><Text style={{ fontFamily: FONT.medium, fontSize: 16, color: '#fff' }}>Reading your card</Text></View>}
        </View>
      </View>
      <Text style={{ fontFamily: FONT.regular, fontSize: 14, color: err ? '#A3260F' : MUTED, marginTop: 12 }}>{err ? 'That didn’t work. Try again.' : card ? 'Face a window. Hold the phone flat above the card.' : 'Face a window for soft, even light.'}</Text>
      <View style={{ width: pw, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
        <Pressable onPress={() => { fx.tick(); onSite(SITES[(SITES.indexOf(site) + 1) % SITES.length]); }} accessibilityRole="button" accessibilityLabel="Change site"><GlassCard radius={22} intensity={35} live={false} style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 14, color: INK }}>{site}</Text></GlassCard></Pressable>
        <Pressable onPress={start} accessibilityRole="button" accessibilityLabel="Start three second timer" style={{ width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: INK, padding: 4, opacity: busy ? 0.4 : 1 }}><View style={{ flex: 1, borderRadius: 40, backgroundColor: INK }} /></Pressable>
        <Pressable onPress={shoot} accessibilityRole="button"><GlassCard radius={22} intensity={35} live={false} style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 14, color: INK }}>Now</Text></GlassCard></Pressable>
      </View>
    </View>
  );
}
