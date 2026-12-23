import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Level = 0 | 1 | 2; // off, soft, full (motion: 0 calm, 2 full)
export type Settings = { sound: Level; haptics: Level; motion: Level };
let state: Settings = { sound: 2, haptics: 2, motion: 2 };
const subs = new Set<() => void>();
const KEY = 'ngozi.feel';
AsyncStorage.getItem(KEY).then(v => { if (v) { state = { ...state, ...JSON.parse(v) }; subs.forEach(f => f()); } }).catch(() => {});

export const getSettings = () => state;
export function setSettings(p: Partial<Settings>) {
  state = { ...state, ...p }; subs.forEach(f => f());
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}
export const useSettings = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => state);
