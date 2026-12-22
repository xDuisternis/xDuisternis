import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { createExercise, getExercise, updateCustomExercise } from '../db/exercises';
import { ALL_MUSCLES, EQUIPMENT_LABEL, MUSCLE_LABEL, type Equipment, type Exercise, type LoadMode, type Muscle, type Role } from '../domain/types';
import { useData } from '../hooks/data';
import { Button, Chip, Field, Segmented, Sheet, T, Wrap } from '../ui/kit';
import { S } from '../ui/theme';

/** Alta y edición de ejercicios propios. */
export function ExerciseForm({ open, onClose, onSaved, initialName = '', edit }: { open: boolean; onClose: () => void; onSaved: (e: Exercise) => void; initialName?: string; edit?: Exercise }) {
  const { db, bump, settings } = useData();
  const [name, setName] = useState(''), [variant, setVariant] = useState(''), [eq, setEq] = useState<Equipment>('maquina'), [load, setLoad] = useState<LoadMode>('total'), [role, setRole] = useState<Role>('accessory'), [p, setP] = useState<Muscle[]>([]), [s, setS] = useState<Muscle[]>([]), [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (!open) return; setName(edit?.name ?? initialName); setVariant(edit?.variant ?? ''); setEq(edit?.equipment ?? 'maquina'); setLoad(edit?.loadMode ?? 'total'); setRole(edit?.role ?? 'accessory'); setP(edit?.primary ?? []); setS(edit?.secondary ?? []); setErr(null); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = (xs: Muscle[], m: Muscle) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]);
  const save = async () => {
    if (!name.trim()) return setErr('Escribe un nombre.');
    if (!p.length) return setErr('Elige al menos un músculo principal para que cuente en las estadísticas.');
    const base = { name, variant, equipment: eq, loadMode: load, primary: p, secondary: s.filter((m) => !p.includes(m)) };
    let id = edit?.id;
    if (id) await updateCustomExercise(db, id, base);
    else id = await createExercise(db, { ...base, role, compound: role === 'main', cues: [], pose: '', incrementKg: 2.5, restSeconds: role === 'main' ? settings.rest.compound : settings.rest.isolation, rirMin: 1, rirMax: 2 });
    bump(); onSaved((await getExercise(db, id))!);
  };
  return (
    <Sheet open={open} onClose={onClose} title={edit ? 'Editar ejercicio' : 'Crear ejercicio'}>
      <Field label="Nombre" value={name} onChangeText={(t) => { setName(t); setErr(null); }} maxLength={60} />
      <Field label="Variante (opcional)" value={variant} onChangeText={setVariant} maxLength={60} placeholder="Agarre, banco, posición" />
      <View style={{ gap: S.sm }}><T v="label">Material</T><Wrap>{(Object.keys(EQUIPMENT_LABEL) as Equipment[]).map((x) => <Chip key={x} label={EQUIPMENT_LABEL[x]} on={eq === x} onPress={() => { setEq(x); setLoad(x === 'mancuernas' ? 'per_hand' : x === 'corporal' ? 'bodyweight' : 'total'); }} />)}</Wrap></View>
      <View style={{ gap: S.sm }}><T v="label">Cómo apuntas el peso</T><Segmented value={load} onChange={setLoad} options={[{ id: 'total', label: 'Total' }, { id: 'per_hand', label: 'Por mano' }, { id: 'bodyweight', label: 'Lastre' }]} /></View>
      {!edit && <View style={{ gap: S.sm }}><T v="label">Papel en la sesión</T><Segmented value={role} onChange={setRole} options={[{ id: 'main', label: 'Principal' }, { id: 'accessory', label: 'Accesorio' }]} /></View>}
      <View style={{ gap: S.sm }}><T v="label">Músculos principales</T><Wrap>{ALL_MUSCLES.map((m) => <Chip key={m} label={MUSCLE_LABEL[m]} on={p.includes(m)} onPress={() => { setP(flip(p, m)); setErr(null); }} />)}</Wrap></View>
      <View style={{ gap: S.sm }}><T v="label">Músculos secundarios</T><Wrap>{ALL_MUSCLES.filter((m) => !p.includes(m)).map((m) => <Chip key={m} label={MUSCLE_LABEL[m]} on={s.includes(m)} onPress={() => setS(flip(s, m))} />)}</Wrap></View>
      {err && <T v="label" c="#DE7B5B">{err}</T>}
      <Button title="Guardar ejercicio" onPress={save} />
    </Sheet>
  );
}
