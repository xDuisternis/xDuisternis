import type { Food } from '../db/nutrition';

/**
 * Open Food Facts (licencia ODbL): base colaborativa de productos envasados. Solo se consulta cuando el usuario
 * lo pide y solo se envía el texto o el código de barras buscado.
 */
const BASE = 'https://world.openfoodfacts.org';
const FIELDS = 'code,product_name,product_name_es,brands,nutriments,serving_quantity';
export type RemoteFood = Omit<Food, 'id' | 'favorite'>;
interface Product { code?: string; product_name?: string; product_name_es?: string; brands?: string; serving_quantity?: number | string; nutriments?: Record<string, number | string | undefined> }

/** Descarta productos con nutrientes incompletos: es preferible no mostrarlos a completar valores. */
export function toFood(p: Product): RemoteFood | null {
  const n = (k: string) => { const v = p.nutriments?.[k]; const x = typeof v === 'string' ? Number(v) : v; return typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null; };
  const name = (p.product_name_es || p.product_name || '').trim();
  const kj = n('energy-kj_100g') ?? n('energy_100g');
  const kcal = n('energy-kcal_100g') ?? (kj == null ? null : Math.round(kj / 4.184));
  const protein = n('proteins_100g'), fat = n('fat_100g'), carbs = n('carbohydrates_100g');
  if (!name || !p.code || kcal == null || protein == null || fat == null || carbs == null || kcal > 950 || protein > 100 || fat > 100 || carbs > 100) return null;
  const serving = Number(p.serving_quantity);
  return { name, brand: (p.brands ?? '').split(',')[0].trim(), kcal, protein, fat, carbs, servingG: serving > 0 && serving < 2000 ? serving : null, source: 'off', sourceRef: `openfoodfacts:${p.code}`, barcode: p.code };
}
async function get<T>(url: string): Promise<T | null> {
  const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 12000);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'TROYA/1.0 (Android; app personal)' }, signal: ctrl.signal });
    if (r.status === 404) return null;
    if (r.status === 429 || r.status === 503) throw new Error('Open Food Facts limita las consultas. Espera un minuto y vuelve a intentarlo.');
    if (!r.ok) throw new Error(`Open Food Facts no responde (error ${r.status}).`);
    return (await r.json()) as T;
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('Open Food Facts')) throw e;
    throw new Error('Sin conexión con Open Food Facts. Puedes añadir el alimento a mano.');
  } finally { clearTimeout(t); }
}
export async function lookupBarcode(code: string): Promise<RemoteFood | null> {
  const r = await get<{ product?: Product }>(`${BASE}/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  return r?.product ? toFood({ ...r.product, code }) : null;
}
/** La API v2 no admite búsqueda por texto, así que se usa el buscador clásico. */
export async function searchRemote(text: string): Promise<RemoteFood[]> {
  const r = await get<{ products?: Product[] }>(`${BASE}/cgi/search.pl?search_terms=${encodeURIComponent(text)}&search_simple=1&action=process&json=1&page_size=24&lc=es&fields=${FIELDS}`);
  return (r?.products ?? []).map(toFood).filter((x): x is RemoteFood => !!x);
}
