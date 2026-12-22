import * as ImagePicker from 'expo-image-picker';
import * as LocalAuth from 'expo-local-authentication';
import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AppState, Image, Platform, View } from 'react-native';
import { insertPhoto, POSES, type PhotoPose } from '../db/body';
import { uid } from '../db/types';
import { isISODate, shortDate } from '../domain/dates';
import { useData, useUnits } from '../hooks/data';
import { photoUri, storePhoto } from '../services/files';
import { IconCamera, IconImage, IconLock } from '../ui/icons';
import { Button, Chip, Field, Loading, Note, Sheet, T, useDialog, Wrap } from '../ui/kit';
import { C, R, S } from '../ui/theme';

let unlockedAt = 0;
const GRACE = 60000;
/** Pide huella o PIN antes de mostrar fotos y, si está activado, impide capturas de pantalla. */
export function PhotoGate({ children }: { children: ReactNode }) {
  const { settings: { lockPhotos, hidePhotosInScreenshots } } = useData();
  const [ok, setOk] = useState(!lockPhotos || Date.now() - unlockedAt < GRACE);
  const ask = useCallback(async () => { const r = await LocalAuth.authenticateAsync({ promptMessage: 'Desbloquea tus fotos', cancelLabel: 'Cancelar' }); if (r.success) { unlockedAt = Date.now(); setOk(true); } }, []);
  useEffect(() => { if (lockPhotos && !ok) void ask(); }, [lockPhotos]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!lockPhotos) return; const s = AppState.addEventListener('change', (a) => { if (a === 'background') { unlockedAt = 0; setOk(false); } }); return () => s.remove(); }, [lockPhotos]);
  useEffect(() => { if (Platform.OS === 'web' || !hidePhotosInScreenshots) return; // Una etiqueta por pantalla: al cerrar el comparador, la lista de fotos que queda debajo sigue protegida.
    const tag = uid(); void preventScreenCaptureAsync(tag).catch(() => undefined); return () => { void allowScreenCaptureAsync(tag).catch(() => undefined); }; }, [hidePhotosInScreenshots]);
  if (ok || !lockPhotos) return <>{children}</>;
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: S.lg, paddingVertical: 60 }}><IconLock size={34} color={C.bronze} /><T c={C.muted} center>Tus fotos están protegidas.</T><Button title="Desbloquear" kind="secondary" onPress={ask} /></View>;
}
export const Photo = ({ file, style, label }: { file: string; style: object; label: string }) => <Image source={{ uri: photoUri(file) }} accessibilityLabel={label} resizeMode="cover" style={[{ backgroundColor: C.raised }, style]} />;

export async function pickImage(from: 'camera' | 'library'): Promise<string | null | 'denied'> {
  if (from === 'camera') { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return 'denied'; }
  const o: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false };
  const r = from === 'camera' ? await ImagePicker.launchCameraAsync({ ...o, cameraType: ImagePicker.CameraType.front }) : await ImagePicker.launchImageLibraryAsync(o);
  return r.canceled ? null : r.assets[0].uri;
}
export function AddPhoto({ open, onClose, pose: initial = 'frontal' }: { open: boolean; onClose: () => void; pose?: PhotoPose }) {
  const { db, today, bump } = useData(), u = useUnits(), { toast } = useDialog();
  const [pose, setPose] = useState<PhotoPose>(initial), [date, setDate] = useState(today), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [w, setW] = useState<{ date: string; value: number } | null>(null);
  const valid = isISODate(date) && date <= today;
  useEffect(() => { if (valid) void db.get<{ date: string; value: number }>("SELECT date, value FROM body_metrics WHERE metric = 'peso' AND date <= ? ORDER BY date DESC LIMIT 1", [date]).then(setW); }, [db, date, valid]);
  const take = async (from: 'camera' | 'library') => {
    setBusy(true);
    try {
      const uri = await pickImage(from);
      if (uri === 'denied') return toast('Activa el permiso de cámara en los ajustes de Android.');
      if (!uri) return;
      const id = uid(), fileName = await storePhoto(uri, id);
      await insertPhoto(db, { id, date, pose, fileName, weight: w?.value ?? null, note: note.trim() });
      bump(); setNote(''); onClose(); toast('Foto guardada en este teléfono');
    } catch { toast('No se ha podido guardar la foto.'); } finally { setBusy(false); }
  };
  return (
    <Sheet open={open} onClose={onClose} title="Nueva foto">
      <Wrap>{POSES.map((p) => <Chip key={p.id} label={p.label} on={pose === p.id} onPress={() => setPose(p.id)} />)}</Wrap>
      <Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} maxLength={10} error={valid ? null : 'Escribe una fecha válida que no sea futura.'} />
      <T v="small">{w ? `Se guardará con el peso del ${shortDate(w.date)}: ${u.kg(w.value, 1)}.` : 'No hay un peso registrado para esa fecha.'}</T>
      <Field label="Nota (opcional)" value={note} onChangeText={setNote} maxLength={120} />
      {busy ? <View style={{ height: 60 }}><Loading /></View> : <View style={{ gap: S.sm }}><Button icon={IconCamera} title="Hacer foto" disabled={!valid} onPress={() => take('camera')} /><Button icon={IconImage} kind="secondary" title="Elegir de la galería" disabled={!valid} onPress={() => take('library')} /></View>}
      <Note>Misma luz, misma distancia y misma hora: así la comparación es fiable. La foto se guarda dentro de TROYA; si la eliges de la galería, el original sigue allí.</Note>
    </Sheet>
  );
}
export const thumb = { width: '100%' as const, aspectRatio: 3 / 4, borderRadius: R.sm };
