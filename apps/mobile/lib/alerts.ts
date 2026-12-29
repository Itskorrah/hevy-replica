import { clockEndsAt, nextSet, type Session } from '@log/core';
import * as Notifications from 'expo-notifications';
import { AppState, Platform } from 'react-native';
import { getMeta, setMeta } from '../db/meta';
import { startRest, stopRest, type AlarmKind } from '../native/surfaces';
import { getStore, settings } from './boot';
import { live } from './data';
import { findSet } from './editor';
import { t } from './i18n';
import { playRestOver, restSoundFile, vibrate } from './sounds';

type Permission = 'allowed' | 'refused' | 'unasked';
const said = ({ granted, canAskAgain, status }: Notifications.NotificationPermissionsStatus): Permission => (granted ? 'allowed' : status === 'undetermined' || (Platform.OS === 'android' && canAskAgain) ? 'unasked' : 'refused');
export const alertPermission = async (): Promise<Permission> => said(await Notifications.getPermissionsAsync());
export const askAlerts = async (): Promise<Permission> => {
  const answer = said(await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } }));
  // A rest may be running already.
  if (answer === 'allowed') { waiting.clear(); plan(); }
  return answer;
};

/** The question what the alerts are for is asked once in the life of the app. */
export const mayExplainAlerts = async (): Promise<boolean> => getMeta(getStore(), 'alerts_explained') === null && (await alertPermission()) === 'unasked';
export const alertsExplained = () => setMeta(getStore(), 'alerts_explained', '1');

interface Alarm { endsAt: number; title: string; detail: string }

function alarmsOf(s: Session | null): Partial<Record<AlarmKind, Alarm>> {
  if (!s) return {};
  const next = s.rest && findSet(s, nextSet(s, s.rest.setId, settings.get().smartSupersetScroll) ?? '');
  const clock = clockEndsAt(s.clock);
  return {
    ...(s.rest && { rest: { endsAt: s.rest.endsAt, title: t('alert.rest'), detail: next ? t('alert.next', { name: next.exercise.name }) : t('alert.last') } }),
    ...(clock !== null && { clock: { endsAt: clock, title: t('alert.clock'), detail: s.title || t('workout.untitled') } }),
  };
}

/** What the system has been told, so that it is told only once. */
const waiting = new Map<AlarmKind, { key: string; timer: ReturnType<typeof setTimeout> }>();

function set(kind: AlarmKind, { endsAt, title, detail }: Alarm): void {
  const sound = restSoundFile();
  if (Platform.OS === 'android') startRest(kind, endsAt, title, detail, sound ?? '');
  else void Notifications.scheduleNotificationAsync({
    identifier: kind,
    content: { title, body: detail, sound: sound ? `${sound}.wav` : false },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: endsAt },
  }).catch((error) => console.warn('Alert', error));
}
function cancel(kind: AlarmKind): void {
  if (Platform.OS === 'android') return stopRest(kind);
  void Notifications.cancelScheduledNotificationAsync(kind).catch(() => {});
  void Notifications.dismissNotificationAsync(kind).catch(() => {});
}

/** On screen the app says it itself: the system's banner would cover the set about to be logged. */
function ring(): void {
  if (AppState.currentState !== 'active') return;
  playRestOver();
  vibrate('alarm');
}

const LATE_MS = 1500;

function plan(): void {
  const alarms = alarmsOf(live.get().session);
  for (const kind of ['rest', 'clock'] as const) {
    const alarm = alarms[kind];
    const old = waiting.get(kind);
    // One that is over needs nothing more: it rang, here or from the system.
    const key = alarm && `${alarm.endsAt} ${alarm.title} ${alarm.detail} ${restSoundFile()}`;
    if (old?.key === key || (!old && !alarm)) continue;
    clearTimeout(old?.timer);
    waiting.delete(kind);
    if (!alarm) { cancel(kind); continue; }
    const left = alarm.endsAt - Date.now();
    if (left > 0) set(kind, alarm);
    // A timer of a sleeping app fires when it wakes up. The system has rung by then.
    waiting.set(kind, { key: key!, timer: setTimeout(() => { if (left > 0 && Date.now() - alarm.endsAt < LATE_MS) ring(); }, Math.max(0, left)) });
  }
}

let planned = false;
/** After the screen has shown the change: ticking a set never waits for the system. Several changes at once are one plan. */
function planSoon(): void {
  if (planned) return;
  planned = true;
  setTimeout(() => { planned = false; plan(); }, 0);
}

/** Follows the workout. The end time is the truth, so it does not matter how often this starts again. */
export function startAlerts(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldPlaySound: false, shouldSetBadge: false, shouldShowBanner: false, shouldShowList: false }),
  });
  live.subscribe(planSoon);
  settings.subscribe(planSoon);
  plan();
}
