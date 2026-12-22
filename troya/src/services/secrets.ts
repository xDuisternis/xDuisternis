import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
/** Claves cifradas con Android Keystore. No se incluyen en las copias de seguridad ni en las exportaciones. */
export type SecretId = 'hevy_api_key' | 'coach_token';
const web = Platform.OS === 'web';
export const getSecret = async (id: SecretId) => (web ? null : SecureStore.getItemAsync(id));
export const setSecret = async (id: SecretId, value: string) => { if (web) return; if (value) await SecureStore.setItemAsync(id, value); else await SecureStore.deleteItemAsync(id); };
