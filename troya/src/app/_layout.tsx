import { FunnelDisplay_600SemiBold } from '@expo-google-fonts/funnel-display/600SemiBold';
import { FunnelDisplay_700Bold } from '@expo-google-fonts/funnel-display/700Bold';
import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { useFonts } from 'expo-font';
import { router, Stack, ThemeProvider, DarkTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StartError } from '../features/StartError';
import { DataProvider, useData } from '../hooks/data';
import { onNotificationUrl, setupNotifications, syncReminders } from '../services/notifications';
import { rest } from '../services/restTimer';
import { dailyCopy } from '../services/files';
import { syncSteps } from '../services/stepSync';
import { DialogProvider, Loading } from '../ui/kit';
import { C } from '../ui/theme';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, text: C.text, border: C.lineSoft, primary: C.ember } };

/** Tareas ligadas a la vida de la app: ocultar la carga, recuperar el descanso y abrir avisos. */
function Lifecycle() {
  const { db, settings, version, bump, today } = useData();
  const { timer, reminders, health, autoBackup } = settings;
  useEffect(() => { void SplashScreen.hideAsync().catch(() => undefined); void setupNotifications().catch(() => undefined); void rest.restore(db); return onNotificationUrl((url) => router.push(url)); }, [db]);
  useEffect(() => rest.configure(timer), [timer]);
  useEffect(() => { const t = setTimeout(() => void syncReminders(db).catch(() => undefined), 1500); return () => clearTimeout(t); }, [db, reminders, version]);
  // Copia interna diaria, cuando la portada ya está lista.
  useEffect(() => { if (!autoBackup) return; const t = setTimeout(() => void dailyCopy(db).catch(() => undefined), 6000); return () => clearTimeout(t); }, [db, autoBackup, today]);
  // Pasos: al abrir la app y cada vez que se vuelve a ella.
  useEffect(() => {
    if (!health.steps) return;
    const pull = () => void syncSteps(db, today).then((changed) => { if (changed) bump(); }).catch(() => undefined);
    pull(); const sub = AppState.addEventListener('change', (x) => { if (x === 'active') pull(); });
    return () => sub.remove();
  }, [db, health.steps, today, bump]);
  return null;
}
export default function RootLayout() {
  const [fonts, fontError] = useFonts({ FunnelDisplay_600SemiBold, FunnelDisplay_700Bold, Geist_400Regular, Geist_500Medium, Geist_600SemiBold });
  if (!fonts && !fontError) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <StatusBar style="light" />
      <ThemeProvider value={theme}>
        <DataProvider fallback={<Loading />} onError={(e, retry) => <StartError error={e} retry={retry} />}>
          <DialogProvider>
            <Lifecycle />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'ios_from_right', animationDuration: 280 }} />
          </DialogProvider>
        </DataProvider>
      </ThemeProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
