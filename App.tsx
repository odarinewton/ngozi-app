import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import * as Device from 'expo-device';
import { Jost_300Light, Jost_400Regular, Jost_500Medium, useFonts } from '@expo-google-fonts/jost';
import { Backdrop } from './src/components/Backdrop';
import { Compass, Dest } from './src/components/Compass';
import { GlassCard } from './src/components/Glass';
import { Logo } from './src/components/Logo';
import { VisualLayer } from './src/components/VisualLayer';
import { DestScreen } from './src/screens/Dest';
import { Feel } from './src/screens/Feel';
import { Capture } from './src/screens/Capture';
import { Result } from './src/screens/Result';
import { Retake } from './src/screens/Retake';
import { Consent } from './src/screens/Consent';
import { Why } from './src/screens/Why';
import { EstimateScreen } from './src/screens/Estimate';
import { Estimate } from './src/vision/nocard';
import { melaninIndex } from './src/vision/color';
import { Data, Exposure, Mode, addRecord, buildRecord, flush, loadData, saveConsent } from './src/data';
import { Analysis, Issue } from './src/vision/analyze';
import { fx } from './src/feedback';
import { FONT, GROUND, INK, MUTED, TONES } from './src/theme';

type Route = { name: 'home' } | { name: 'feel' } | { name: 'why' } | { name: 'consent'; next: Mode } | { name: 'capture'; mode: Mode } | { name: 'retake'; issues: Issue[]; mode: Mode }
  | { name: 'result'; mode: Mode; an: Analysis; exposure?: Exposure } | { name: 'dest'; id: Dest } | { name: 'estimate'; mode: Mode; est: Estimate; exposure?: Exposure };

function Root() {
  const insets = useSafeAreaInsets();
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [data, setData] = useState<Data>({ consent: null, records: [], baselines: {} });
  const [site, setSite] = useState('Inner forearm');
  const [card, setCard] = useState(false); // no card by default, so anyone can start
  useEffect(() => { loadData().then(setData); flush(); }, []);
  const tone = TONES[6];
  const start = (mode: Mode) => setRoute(data.consent ? { name: 'capture', mode } : { name: 'consent', next: mode });
  const home = () => setRoute({ name: 'home' });
  async function save(r: Extract<Route, { name: 'result' }>, asBase: boolean, dE?: number) {
    const rec = buildRecord(r.an, r.mode, site, data.consent!.pid, Device.modelName ?? 'unknown', r.exposure, data.baselines[site], dE);
    setData(await addRecord(data, rec, asBase)); home();
  }
  async function saveEstimate(r: Extract<Route, { name: 'estimate' }>) {
    const s = r.est.spots[0];
    setData(await addRecord(data, { v: 1, source: 'estimate', pid: data.consent!.pid, date: new Date().toISOString().slice(0, 10), site, mode: r.mode, lab: s.lab, mi: melaninIndex(s.lab[0]), ita: 0, calErr: -1, sdL: -1, conf: 'estimate', issues: r.est.issues, evenness: s.evenness, device: Device.modelName ?? 'unknown', exposure: r.exposure, patchRaw: [], skinRaw: [0, 0, 0], cardVersion: 'none' }, false)); home();
  }
  const hideCompass = ['estimate', 'home', 'capture', 'consent', 'retake', 'result'].includes(route.name);
  let body: React.ReactNode = null;
  if (route.name === 'home') body = (
    <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12, paddingHorizontal: 28 }}>
      <View style={s.brand}><Logo size={40} /><Text style={s.word}>ngozi</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Feel settings" onPress={() => { fx.open(); setRoute({ name: 'feel' }); }} style={{ position: 'absolute', right: 24, top: insets.top + 6 }}>
        <GlassCard radius={22} intensity={35} live={false} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={20} height={20} viewBox="0 0 100 100"><Path d="M50 4 Q53 47 96 50 Q53 53 50 96 Q47 53 4 50 Q47 47 50 4Z" fill={INK} /></Svg>
        </GlassCard>
      </Pressable>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Compass size={170} color={tone} onGo={d => setRoute({ name: 'dest', id: d })} onTap={() => start('makeup')} hints /></View>
      <Text style={s.h1}>Ready when you are.</Text>
      <Text style={s.sub}>Tap the orb to start, with or without a card. Flick it to go anywhere.</Text>
      <Pressable onPress={() => { fx.open(); setRoute({ name: 'why' }); }} style={{ height: 36, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: FONT.regular, fontSize: 15, color: INK }}>Why a card?</Text></Pressable>
      <Text style={s.foot}>For skin care and beauty. Not a medical diagnosis.</Text>
    </View>);
  else if (route.name === 'feel') body = <Feel />;
  else if (route.name === 'why') body = <Why onStart={() => start('skin')} />;
  else if (route.name === 'dest') body = <DestScreen id={route.id} data={data} onStart={start} />;
  else if (route.name === 'consent') { const next = route.next; body = <Consent onClose={home} onAgree={async () => { const c = await saveConsent(); setData(d => ({ ...d, consent: c })); setRoute({ name: 'capture', mode: next }); }} onGuest={async () => { const c = await saveConsent(true); setData(d => ({ ...d, consent: c })); setRoute({ name: 'capture', mode: next }); }} />; }
  else if (route.name === 'capture') { const mode = route.mode; body = <Capture mode={mode} site={site} card={card} onCard={setCard} onSite={setSite} onClose={home} onEstimate={(est, exposure) => setRoute(est.ok ? { name: 'estimate', mode, est, exposure } : { name: 'retake', issues: est.issues, mode })} onResult={(an, exposure) => setRoute(an.ok ? { name: 'result', mode, an, exposure } : { name: 'retake', issues: an.hard, mode })} />; }
  else if (route.name === 'retake') { const mode = route.mode; body = <Retake issues={route.issues} onRetake={() => setRoute({ name: 'capture', mode })} onClose={home} />; }
  else if (route.name === 'estimate') { const r = route; body = <EstimateScreen mode={r.mode} est={r.est} onSave={() => saveEstimate(r)} onRetake={() => setRoute({ name: 'capture', mode: r.mode })} onCard={() => { setCard(true); setRoute({ name: 'why' }); }} onClose={home} />; }
  else if (route.name === 'result') {
    const r = route; const prev = data.records.find(x => x.site === site && x.source !== 'estimate');
    body = <Result mode={r.mode} an={r.an} baseline={data.baselines[site]} prev={prev} onSave={(b, dE) => save(r, b, dE)} onRetake={() => setRoute({ name: 'capture', mode: r.mode })} onClose={home} />;
  }
  return (
    <View style={{ flex: 1, backgroundColor: GROUND }}>
      <Backdrop tone={tone} />
      {route.name === 'home' ? body : <Animated.View key={route.name + ('id' in route ? route.id : '')} entering={FadeInDown.springify().damping(18)} style={{ flex: 1 }}>{body}</Animated.View>}
      {!hideCompass && <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 10, alignItems: 'center' }}><Compass size={64} color={tone} onGo={d => setRoute({ name: 'dest', id: d })} onTap={home} /></View>}
      {(route.name === 'result' || route.name === 'retake') ? null : null}
      <VisualLayer />
    </View>
  );
}
export default function App() {
  const [ok] = useFonts({ Jost_300Light, Jost_400Regular, Jost_500Medium });
  if (!ok) return null;
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><Root /></SafeAreaProvider></GestureHandlerRootView>;
}
const s = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  word: { fontFamily: FONT.medium, fontSize: 24, letterSpacing: 0.5, color: INK },
  h1: { fontFamily: FONT.light, fontSize: 36, lineHeight: 40, letterSpacing: -0.5, color: INK, textAlign: 'center' },
  sub: { fontFamily: FONT.regular, fontSize: 16, lineHeight: 23, color: MUTED, textAlign: 'center', marginTop: 8, marginBottom: 6 },
  foot: { fontFamily: FONT.regular, fontSize: 12, color: MUTED, textAlign: 'center' },
});
