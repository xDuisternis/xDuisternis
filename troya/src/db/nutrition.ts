import { normalize } from '../domain/format';
import type { MealId } from '../domain/nutrition';
import type { Macros } from '../domain/types';
import { nowISO, uid, type Db } from './types';
import { undoable } from './undo';

export interface Food extends Macros { id: string; name: string; brand: string; servingG: number | null; source: 'usda' | 'user' | 'off'; sourceRef: string; barcode: string | null; favorite: boolean }
export interface MealEntry extends Macros { id: string; date: string; meal: MealId; foodId: string | null; name: string; grams: number | null }
type Row = Omit<Food, 'favorite'> & { favorite: number };
const F = 'id, name, brand, kcal, protein, fat, carbs, serving_g AS servingG, source, source_ref AS sourceRef, barcode, favorite';
const map = (r: Row): Food => ({ ...r, favorite: !!r.favorite });

/** Busca sin distinguir acentos. Sin texto: favoritos, después los más usados y el resto por orden alfabético. */
export async function searchFoods(db: Db, q: string, limit = 60): Promise<Food[]> {
  const rows = (await db.all<Row>(`SELECT ${F}, (SELECT COUNT(*) FROM meal_entries m WHERE m.food_id = foods.id) AS uses FROM foods WHERE archived = 0 ORDER BY favorite DESC, uses DESC, name COLLATE NOCASE`)).map(map);
  const words = normalize(q).split(' ').filter(Boolean);
  if (!words.length) return rows.slice(0, limit);
  return rows.filter((f) => { const t = normalize(`${f.name} ${f.brand}`); return words.every((w) => t.includes(w)); }).slice(0, limit);
}
export const getFood = async (db: Db, id: string) => { const r = await db.get<Row>(`SELECT ${F} FROM foods WHERE id = ?`, [id]); return r ? map(r) : null; };
export const foodByBarcode = async (db: Db, code: string) => { const r = await db.get<Row>(`SELECT ${F} FROM foods WHERE barcode = ? AND archived = 0`, [code]); return r ? map(r) : null; };
export async function saveFood(db: Db, f: Omit<Food, 'id' | 'favorite'> & { id?: string }): Promise<string> {
  if (f.id) {
    await db.run('UPDATE foods SET name = ?, brand = ?, kcal = ?, protein = ?, fat = ?, carbs = ?, serving_g = ?, barcode = ?, archived = 0 WHERE id = ?', [f.name, f.brand, f.kcal, f.protein, f.fat, f.carbs, f.servingG, f.barcode, f.id]);
    return f.id;
  }
  const dup = f.barcode ? await db.get<{ id: string }>('SELECT id FROM foods WHERE barcode = ?', [f.barcode]) : null;
  if (dup) return saveFood(db, { ...f, id: dup.id });
  const id = uid();
  await db.run('INSERT INTO foods (id, name, brand, kcal, protein, fat, carbs, serving_g, source, source_ref, barcode) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [id, f.name, f.brand, f.kcal, f.protein, f.fat, f.carbs, f.servingG, f.source, f.sourceRef, f.barcode]);
  return id;
}
export const toggleFavorite = (db: Db, id: string) => db.run('UPDATE foods SET favorite = 1 - favorite WHERE id = ?', [id]);
/** Se archiva: las comidas ya registradas guardan sus propios valores y no cambian. */
export const archiveFood = (db: Db, id: string) => db.run('UPDATE foods SET archived = 1, barcode = NULL WHERE id = ?', [id]);

export const entriesOf = (db: Db, date: string) => db.all<MealEntry>('SELECT id, date, meal, food_id AS foodId, name, grams, kcal, protein, fat, carbs FROM meal_entries WHERE date = ? ORDER BY created_at', [date]);
export async function saveEntry(db: Db, e: Omit<MealEntry, 'id'> & { id?: string }) {
  if (e.id) await db.run('UPDATE meal_entries SET meal = ?, name = ?, grams = ?, kcal = ?, protein = ?, fat = ?, carbs = ? WHERE id = ?', [e.meal, e.name, e.grams, e.kcal, e.protein, e.fat, e.carbs, e.id]);
  else await db.run('INSERT INTO meal_entries (id, date, meal, food_id, name, grams, kcal, protein, fat, carbs, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [uid(), e.date, e.meal, e.foodId, e.name, e.grams, e.kcal, e.protein, e.fat, e.carbs, nowISO()]);
}
export const deleteEntry = (db: Db, id: string) => undoable(db, 'Comida eliminada', (db) => db.run('DELETE FROM meal_entries WHERE id = ?', [id]));
export const copyMeals = (db: Db, from: string, to: string, meal?: MealId) => undoable(db, 'Comidas copiadas', async (db) => {
  for (const e of await entriesOf(db, from)) if (!meal || e.meal === meal) await db.run('INSERT INTO meal_entries (id, date, meal, food_id, name, grams, kcal, protein, fat, carbs, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)', [uid(), to, e.meal, e.foodId, e.name, e.grams, e.kcal, e.protein, e.fat, e.carbs, nowISO()]);
});
export async function dayTotals(db: Db, from: string, to: string): Promise<{ date: string; total: Macros }[]> {
  return (await db.all<Macros & { date: string }>('SELECT date, SUM(kcal) AS kcal, SUM(protein) AS protein, SUM(fat) AS fat, SUM(carbs) AS carbs FROM meal_entries WHERE date BETWEEN ? AND ? GROUP BY date ORDER BY date', [from, to]))
    .map(({ date, ...total }) => ({ date, total }));
}
