import { Linking } from 'react-native';
import { aggregateGroupByPeriod, getGrantedPermissions, getSdkStatus, initialize, openHealthConnectSettings, requestPermission, SdkAvailabilityStatus } from 'react-native-health-connect';

/**
 * Lectura de pasos desde Health Connect, el almacén de salud de Android que sustituye a Google Fit.
 * Desde Android 14 el propio teléfono cuenta los pasos en cuanto una app tiene este permiso. TROYA solo lee: nunca escribe.
 */
export type HealthStatus = 'ready' | 'update' | 'unavailable';
const STEPS = { accessType: 'read', recordType: 'Steps' } as const;
const isSteps = (p: { accessType: string; recordType: string }) => p.accessType === 'read' && p.recordType === 'Steps';

export async function healthStatus(): Promise<HealthStatus> {
  try {
    const s = await getSdkStatus();
    if (s === SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return 'update';
    return s === SdkAvailabilityStatus.SDK_AVAILABLE && (await initialize()) ? 'ready' : 'unavailable';
  } catch { return 'unavailable'; }
}
export async function hasStepsPermission(): Promise<boolean> {
  try { return (await healthStatus()) === 'ready' && (await getGrantedPermissions()).some(isSteps); } catch { return false; }
}
/** Muestra el permiso del sistema. Si ya se rechazó varias veces, Android no lo enseña y devuelve «no». */
export async function askStepsPermission(): Promise<boolean> {
  if ((await healthStatus()) !== 'ready') return false;
  if (await hasStepsPermission()) return true;
  return (await requestPermission([STEPS])).some(isSteps);
}
export function openHealthSettings() {
  const store = () => void Linking.openURL('market://details?id=com.google.android.apps.healthdata').catch(() => undefined);
  void healthStatus().then((s) => { if (s === 'ready') openHealthConnectSettings(); else store(); }).catch(() => undefined);
}
/** Total por día natural. Health Connect ya descarta los pasos repetidos entre el móvil, el reloj y otras apps. */
export async function readDailySteps(from: string): Promise<{ date: string; steps: number }[]> {
  if (!(await hasStepsPermission())) return [];
  const [y, m, d] = from.split('-').map(Number);
  const rows = await aggregateGroupByPeriod({
    recordType: 'Steps', timeRangeSlicer: { period: 'DAYS', length: 1 },
    timeRangeFilter: { operator: 'between', startTime: new Date(y, m - 1, d).toISOString(), endTime: new Date().toISOString() },
  });
  return rows.map((r) => ({ date: r.startTime.slice(0, 10), steps: r.result.COUNT_TOTAL }));
}
