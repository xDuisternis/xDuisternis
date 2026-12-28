import { useData } from '../hooks/data';
import { undoLast } from '../db/undo';
import { useDialog } from '../ui/kit';

/** Aviso con «Deshacer» tras un cambio, y la acción de deshacer el último. */
export function useUndo() {
  const { db, bump, reloadSettings } = useData(), { toast } = useDialog();
  const undo = async () => {
    const s = await undoLast(db).catch(() => null);
    await reloadSettings(); bump(); toast(s ? `Deshecho: ${s.label.toLowerCase()}` : 'No hay nada que deshacer.');
  };
  return { undo, offer: (text: string) => toast(text, { action: 'Deshacer', onPress: () => void undo() }) };
}
