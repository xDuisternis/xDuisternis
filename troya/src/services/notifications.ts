import * as N from 'expo-notifications';
import { Platform } from 'react-native';
import { planBetween } from '../db/plan';
import { loadSettings, type ReminderId } from '../db/settings';
import type { Db } from '../db/types';
import { addDays, fromISODate, today } from '../domain/dates';

const on = Platform.OS !== 'web';
const REST = 'descanso-fin';
export const REMINDERS: { id: ReminderId; label: string; hint: string; body: string; url: string }[] = [
  { id: 'entreno', label: 'Entrenamiento', hint: 'Solo los días con sesión pendiente', body: '', url: '/entrenar' },
  { id: 'pesaje', label: 'Pesaje', hint: 'En ayunas, a la misma hora', body: 'Registra tu peso en ayunas.', url: '/registrar?m=peso' },
  { id: 'cintura', label: 'Medir la cintura', hint: 'Una vez por semana es suficiente', body: 'Mide la cintura a la altura del ombligo.', url: '/registrar?m=cintura' },
  { id: 'nutricion', label: 'Registro nutricional', hint: 'Para cerrar el día', body: 'Completa las comidas que falten de hoy.', url: '/nutricion' },
  { id: 'fotos', label: 'Fotos de evolución', hint: 'El día 1 de cada mes', body: 'Misma luz, misma hora y misma postura.', url: '/fotos' },
  { id: 'revision', label: 'Revisión semanal', hint: 'Balance de la semana', body: 'Revisa cómo ha ido la semana.', url: '/entrenador' },
];

export async function setupNotifications() {
  if (!on) return;
  N.setNotificationHandler({
    handleNotification: async (n) => {
      // Con la app abierta, el fin del descanso ya se ve en pantalla: solo suena.
      const rest = n.request.content.data?.kind === 'rest';
      return { shouldShowBanner: !rest, shouldShowList: !rest, shouldPlaySound: rest, shouldSetBadge: false };
    },
  });
  await N.setNotificationChannelAsync('descanso', { name: 'Fin del descanso', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 300, 150, 300], sound: 'default' });
  await N.setNotificationChannelAsync('descanso-silencio', { name: 'Fin del descanso (sin sonido)', importance: N.AndroidImportance.HIGH, vibrationPattern: [0, 300, 150, 300], sound: null });
  await N.setNotificationChannelAsync('recordatorios', { name: 'Recordatorios', importance: N.AndroidImportance.DEFAULT });
}
export async function askPermission(): Promise<boolean> {
  if (!on) return false;
  const p = await N.getPermissionsAsync();
  return p.granted || (p.canAskAgain && (await N.requestPermissionsAsync()).granted);
}

/** Rehace todos los recordatorios a partir de los ajustes y del calendario. Se llama al abrir la app y al cambiar algo. */
export async function syncReminders(db: Db) {
  if (!on || !(await N.getPermissionsAsync()).granted) return;
  const { reminders } = await loadSettings(db);
  for (const s of await N.getAllScheduledNotificationsAsync()) if (!s.identifier.startsWith(REST)) await N.cancelScheduledNotificationAsync(s.identifier);
  const T = N.SchedulableTriggerInputTypes, channelId = 'recordatorios';
  for (const r of REMINDERS) {
    const c = reminders[r.id];
    if (!c.on) continue;
    const content = { title: r.label, body: r.body, data: { url: r.url } };
    if (r.id === 'entreno') {
      const t = today();
      for (const p of (await planBetween(db, t, addDays(t, 14))).filter((x) => x.kind === 'routine' && x.status === 'planned')) {
        const date = fromISODate(p.date); date.setHours(c.hour, c.minute, 0, 0);
        if (date.getTime() > Date.now()) await N.scheduleNotificationAsync({ content: { ...content, title: 'Hoy entrenas', body: p.title }, trigger: { type: T.DATE, date, channelId } });
      }
    } else if (c.monthly) await N.scheduleNotificationAsync({ content, trigger: { type: T.MONTHLY, day: 1, hour: c.hour, minute: c.minute, channelId } });
    // Expo cuenta 1 = domingo; aquí 1 = lunes.
    else for (const d of c.days) await N.scheduleNotificationAsync({ content, trigger: { type: T.WEEKLY, weekday: (d % 7) + 1, hour: c.hour, minute: c.minute, channelId } });
  }
}

let turn = 0;
/** Aviso del sistema al terminar el descanso: llega aunque la pantalla esté apagada. El permiso se pide una sola vez, en el primer descanso. */
export async function scheduleRest(endsAt: number, next: string, sound: boolean) {
  if (!on) return;
  await cancelRest();
  const mine = turn, id = `${REST}-${endsAt}`, p = await N.getPermissionsAsync();
  const granted = p.granted || (p.status === 'undetermined' && p.canAskAgain && (await N.requestPermissionsAsync()).granted);
  // Si mientras tanto se pausó, se omitió o empezó otro descanso, este aviso ya no vale.
  if (!granted || mine !== turn || endsAt - Date.now() < 1000) return;
  await N.scheduleNotificationAsync({ identifier: id, content: { title: 'Descanso terminado', body: next, sound: sound ? 'default' : false, data: { kind: 'rest', url: '/entrenamiento' } }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: new Date(endsAt), channelId: sound ? 'descanso' : 'descanso-silencio' } });
  if (mine !== turn) await N.cancelScheduledNotificationAsync(id).catch(() => undefined);
}
export async function cancelRest() {
  turn++;
  if (!on) return;
  for (const s of await N.getAllScheduledNotificationsAsync().catch(() => [])) if (s.identifier.startsWith(REST)) await N.cancelScheduledNotificationAsync(s.identifier).catch(() => undefined);
}

export function onNotificationUrl(open: (url: string) => void): () => void {
  if (!on) return () => undefined;
  const go = (r: N.NotificationResponse | null) => { const url = r?.notification.request.content.data?.url; if (typeof url === 'string') { open(url); N.clearLastNotificationResponse(); } };
  go(N.getLastNotificationResponse());
  const s = N.addNotificationResponseReceivedListener(go);
  return () => s.remove();
}
