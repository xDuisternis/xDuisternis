import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Button, T } from '../ui/kit';
import { C, S } from '../ui/theme';

/** Si la base no abre, no se borra ni se recrea nada: los datos siguen en el archivo. */
export function StartError({ error, retry }: { error: Error; retry: () => void }) {
  useEffect(() => { void SplashScreen.hideAsync().catch(() => undefined); }, []);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: S.xl, gap: S.lg }}>
      <T v="title">No se han podido abrir tus datos</T>
      <T c={C.muted}>Siguen guardados en el teléfono; no se ha borrado nada. Cierra otras aplicaciones, comprueba que queda espacio libre y vuelve a intentarlo.</T>
      <T v="small" selectable>{error.message}</T>
      <Button title="Reintentar" onPress={retry} />
    </View>
  );
}
