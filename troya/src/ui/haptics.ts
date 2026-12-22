import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
const on = Platform.OS !== 'web';
export const tap = () => { if (on) void Haptics.selectionAsync().catch(() => undefined); };
export const success = () => { if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined); };
export const alertBuzz = () => { if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined); };
