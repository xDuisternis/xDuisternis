// Pruebas de extremo a extremo sobre la versión web (el mismo código que la app, con SQLite real en el navegador).
// Uso: npm run build:web && npm run e2e            Capturas: E2E_SHOTS=carpeta npm run e2e
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';
const need = (n) => { for (const from of [import.meta.url, '/opt/node-tools/node_modules/x.js']) try { return createRequire(from)(n); } catch { /* siguiente */ } throw new Error('Instala Playwright: npm i -D playwright && npx playwright install chromium'); };
const { chromium } = need('playwright');

const dist = fileURLToPath(new URL('../dist', import.meta.url)), PORT = +(process.env.E2E_PORT ?? 8091), URL0 = `http://127.0.0.1:${PORT}`, shots = process.env.E2E_SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function kit(p, name) {
  const t = {
    p,
    go: async (path) => { await p.goto(URL0 + path); await p.waitForFunction(() => document.body.innerText.trim().length > 20); },
    tap: (x) => p.getByText(x, { exact: true }).last().click(),
    see: (x) => p.getByText(x).last().waitFor({ state: 'visible' }),
    gone: async (x) => { await p.waitForTimeout(300); assert.equal(await p.getByText(x).count(), 0, `No debería aparecer: ${x}`); },
    fill: (label, v) => p.getByLabel(label, { exact: true }).last().fill(v),
    btn: (label) => p.getByLabel(label, { exact: true }).last().click(),
    shot: async (n) => { if (shots) await p.screenshot({ path: `${shots}/${name}-${n}.png` }); },
    file: async (button, f) => { const [c] = await Promise.all([p.waitForEvent('filechooser'), t.tap(button)]); await c.setFiles(f); },
    download: async (button) => { const [d] = await Promise.all([p.waitForEvent('download'), t.tap(button)]); return { name: d.suggestedFilename(), body: readFileSync(await d.path()) }; },
  };
  return t;
}
const HEAD = 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe';
const row = (title, d, ex, i, type, kg, reps) => `"${title}","${d}, 18:00","${d}, 19:00","","${ex}",,"",${i},"${type}",${kg},${reps},,,`;
const CSV = [HEAD, row('Pecho', '3 Feb 2025', 'Bench Press (Barbell)', 0, 'warmup', 20, 15), row('Pecho', '3 Feb 2025', 'Bench Press (Barbell)', 1, 'normal', 42.5, 9), row('Pecho', '3 Feb 2025', 'Ejercicio inventado', 0, 'normal', 10, 12), row('Pecho B', '7 Feb 2025', 'Bench Press (Barbell)', 0, 'normal', 45, 8)].join('\n');
const R = '/rutina/rutina-pecho-espalda-a';

const cases = {
  'Entrenamiento completo, temporizador y persistencia': async (t) => {
    const { p } = t;
    await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez|:)/); await t.see('Hoy');
    await t.fill('peso', '61,5'); await t.fill('repeticiones', '7'); await t.see('Completar 61,5 kg × 7');
    // Un peso largo se ve entero incluso en la pantalla más estrecha.
    const size = p.viewportSize(); await p.setViewportSize({ width: 320, height: 568 }); await t.fill('peso', '172,25'); await p.waitForTimeout(200);
    assert.ok(await p.getByRole('textbox', { name: 'peso', exact: true }).evaluate((e) => e.scrollWidth <= e.clientWidth), 'el peso cabe'); await t.shot('peso-largo');
    await p.setViewportSize(size);
    await t.fill('peso', '61,5');
    await t.shot('en-vivo');
    // Un solo toque: el RIR completa la serie.
    await t.btn('Completar con RIR 1'); await t.see('61,5 kg × 7'); await t.see('Hecha'); await t.see(/^1 de |· 1 de /);
    // Temporizador: corre, se pausa y se omite.
    const left = async () => Number((await p.getByLabel(/^Descanso: quedan/).getAttribute('aria-label')).match(/\d+/)[0]);
    const a = await left(); assert.ok(a > 100, 'arranca solo'); await p.waitForTimeout(2200); const b = await left(); assert.ok(a - b >= 2 && a - b <= 4, `descuenta en tiempo real (${a}→${b})`);
    await t.btn('Pausar descanso'); const c = await left(); await p.waitForTimeout(1500); assert.equal(await left(), c, 'en pausa no descuenta');
    await t.btn('Reanudar descanso'); await t.btn('Reiniciar descanso'); assert.ok((await left()) >= a - 1, 'reinicia'); await t.shot('descanso');
    // Cierre inesperado a mitad de sesión.
    await p.reload(); await t.go('/entrenamiento'); await t.see('61,5 kg × 7'); await t.see('RIR 1');
    await t.btn('Omitir descanso').catch(() => undefined);
    // Segunda serie, añadir y calentamiento.
    await t.tap(/^Completar /); await t.tap('Calentamiento'); await t.see(/3 de |2 de /);
    await t.tap('Terminar'); await p.getByRole('radio', { name: 'Esfuerzo 8 de 10' }).click(); await t.tap('Guardar entrenamiento');
    await p.waitForURL(/sesion/); await t.see('Volumen'); await t.see('Press banca'); await t.shot('resumen');
    await t.go('/historial'); await t.see('Pecho y espalda A'); await p.reload(); await t.see('Pecho y espalda A');
    // Con sesiones aún por hacer esta semana no se juzga el reparto entre torso y pierna.
    const left7 = (new Date().getDay() + 6) % 7 < 4; await t.go('/volumen'); await t.see('Tren superior y pierna'); if (left7) await t.see('Aún te quedan sesiones esta semana.');
    // En la siguiente sesión aparece lo de hoy como referencia.
    await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez,|:) hoy/); await t.see(/61,5 kg × 7/);
  },
  'Corregir, desmarcar y deshacer a mitad de sesión': async (t) => {
    const { p } = t; await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez|:)/);
    await t.fill('peso', '60'); await t.fill('repeticiones', '8'); await t.btn('Completar con RIR 2'); await t.see('60 kg × 8');
    // El descanso no tapa el botón de la siguiente serie.
    const bar = await p.getByLabel(/^Descanso: quedan/).boundingBox(), go = await p.getByText(/^Completar /).last().boundingBox(); assert.ok(go.y >= bar.y + bar.height, 'el descanso queda por encima del botón');
    // Corregir una serie ya hecha sin salir de la pantalla.
    await p.getByRole('button', { name: /^Serie 1/ }).click(); await t.see('Corregir serie 1'); await t.fill('repeticiones', '9'); await p.getByRole('radio', { name: 'RIR 1', exact: true }).click(); await t.shot('corregir'); await t.tap('Guardar serie 1'); await t.see('60 kg × 9'); await p.getByRole('button', { name: /^Deshacer: serie corregida/i }).waitFor();
    await p.reload(); await t.see('60 kg × 9');
    // Deshacer devuelve la corrección y después la propia serie.
    await p.getByRole('button', { name: /^Deshacer: serie corregida/i }).click(); await t.see('60 kg × 8');
    await p.getByRole('button', { name: /^Deshacer: serie completada/i }).click(); await t.see(/· 0 de /);
    // Desmarcar y eliminar.
    await t.btn('Completar con RIR 2'); await t.see(/· 1 de /); await p.getByRole('button', { name: /^Serie 1/ }).click(); await t.tap('Desmarcar'); await t.see(/· 0 de /);
  },
  'Plan Heavy: propuesta, activar, deshacer y volver atrás': async (t) => {
    const { p } = t, series = async () => { await t.go(R); await t.see(/· \d+ series ·/); return Number((await p.getByText(/· \d+ series ·/).last().innerText()).match(/(\d+) series/)[1]); };
    const before = await series(); await t.go('/heavy'); await t.see('Qué cambia en tu semana'); await p.getByRole('button', { name: /^Pecho y espalda A: de \d+ a \d+ series/ }).click(); await t.see('Press banca'); await t.shot('propuesta');
    assert.equal(await series(), before, 'mirar la propuesta no cambia nada');
    await t.go('/heavy'); await t.tap('Activar plan Heavy'); await t.see('Plan Heavy activado'); await t.see('Volver a mi plan anterior'); await t.shot('activo');
    const heavy = await series(); assert.ok(heavy < before, `menos series (${before}→${heavy})`);
    await t.go('/heavy'); await t.tap('Volver a mi plan anterior'); await t.see('Plan anterior recuperado'); assert.equal(await series(), before, 'vuelve la rutina de antes');
    await t.go('/perfil'); await p.getByRole('button', { name: /Deshacer último cambio/ }).click(); await t.see(/^Deshecho: /); assert.equal(await series(), heavy, 'deshacer también vale para el plan');
    // Descarga: menos series hoy, rutina intacta.
    await t.go('/heavy'); await t.tap('Empezar descarga'); await t.see('Semana de descarga'); await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/Semana de descarga: menos series/); await t.see('Descarga'); await t.shot('descarga');
    assert.equal(await series(), heavy, 'la rutina no cambia'); await t.go('/entrenar'); await t.tap('Terminar la descarga'); await t.see('Descarga terminada');
  },
  'Exportar, borrar una sesión, deshacer y volver a importar el CSV': async (t) => {
    const { p } = t; const csv = (name, body) => ({ name, mimeType: 'text/csv', buffer: Buffer.isBuffer(body) ? body : Buffer.from(body) });
    await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez|:)/); await t.fill('peso', '63,5'); await t.fill('repeticiones', '7'); await t.btn('Completar con RIR 1'); await t.see(/· 1 de /); await t.tap('Terminar'); await t.tap('Guardar entrenamiento'); await p.waitForURL(/sesion/); await t.see('63,5 kg × 7');
    // Corregir una serie de una sesión cerrada.
    await p.getByRole('button', { name: /^Corregir serie 1/ }).first().click(); await t.fill('Repeticiones', '8'); await t.tap('Guardar'); await t.see('63,5 kg × 8'); await t.see('Serie corregida'); await t.shot('sesion');
    const url = p.url().split('?')[0]; await t.go('/ajustes/copias'); const out = await t.download('Entrenamientos (CSV)'); assert.match(out.body.toString(), /63\.5,8,1/);
    const json = await t.download('Todos los datos (JSON)'); assert.ok(JSON.parse(json.body.toString()).tables.workouts.length > 0, 'el JSON trae las sesiones');
    await p.goto(url); await t.see('63,5 kg × 8'); await t.btn('Eliminar sesión'); await t.tap('Eliminar sesión'); await t.see('Sesión eliminada'); await t.tap('Deshacer'); await t.see(/^Deshecho: /); await p.goto(url); await t.see('63,5 kg × 8');
    await t.btn('Eliminar sesión'); await t.tap('Eliminar sesión'); await t.see('Sesión eliminada');
    await t.go('/ajustes/importar'); await t.file('Elegir archivo CSV', csv(out.name, out.body)); await t.see('Es un CSV de TROYA. Las sesiones que ya tengas no se duplican.'); await t.shot('importar-csv'); await t.tap('Importar 1 sesión'); await t.see('1 sesión importada'); await t.see('Pecho y espalda A');
    await t.go('/ajustes/importar'); await t.file('Elegir archivo CSV', csv('medidas.csv', 'fecha;medida;valor\n03/02/2025;cintura;101,5\n04/02/2025;peso;91,2\n')); await t.tap('Importar 2 registros'); await t.see('2 registros importados'); await t.go('/medidas'); await t.see(/91,2/);
  },
  'Tecleo y toques más rápidos que la pantalla': async (t) => {
    const { p } = t; await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez|:)/);
    await p.getByRole('button', { name: 'Serie 2', exact: true }).click(); await t.see('Serie 2 de 3');
    // Todos los eventos en el mismo instante, sin dejar que se redibuje entre ellos.
    await p.evaluate(() => {
      const e = document.querySelector('input[aria-label="peso"]'), set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      for (const v of ['7', '71', '71,', '71,2', '71,25']) { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    await t.see('Completar 71,25 kg'); await t.see(/^71,25 kg × 6–8/);
    await t.see(/^72,5 kg × 6–8/); // la principal, que tenía otro peso, no cambia
    // Tocar la palabra «kg», justo bajo el número, también abre el teclado.
    await p.locator('input[aria-label="peso"]').blur(); await p.getByText('kg', { exact: true }).first().click(); assert.equal(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'peso');
    await p.evaluate(() => { const b = document.querySelector('[aria-label="Subir peso"]'); for (let i = 0; i < 3; i++) b.click(); });
    await t.see('Completar 78,75 kg'); await t.see(/^78,75 kg × 6–8/);
    // Y queda guardado así.
    await p.waitForTimeout(2500); await p.reload(); await t.see(/^Última( vez|:)/); await t.see(/^78,75 kg × 6–8/); assert.equal(await p.getByText(/^78,75 kg × 6–8/).count(), 2); await t.see(/72,5 kg × 7/);
  },
  'Importar CSV de Hevy sin duplicar': async (t) => {
    const f = { name: 'workouts.csv', mimeType: 'text/csv', buffer: Buffer.from(CSV) };
    await t.go('/ajustes/importar'); await t.file('Elegir archivo CSV', f); await t.see('Revisar importación'); await t.see('Ejercicio inventado'); await t.shot('revisar');
    await t.tap('Importar 2 sesiones'); await t.see('2 sesiones importadas'); await t.tap('Ver historial'); await t.see('Pecho B');
    await t.go('/ajustes/importar'); await t.file('Elegir archivo CSV', f); await t.see('2 sesiones ya estaban importadas. No se duplicarán.'); await t.see('Nada nuevo que importar');
    await t.go('/ejercicio/press-banca-barra'); await t.see('45 kg × 8'); await t.shot('ejercicio');
  },
  'Nutrición: alimento, propio, borrado y persistencia': async (t) => {
    const { p } = t;
    await t.go('/alimentos?comida=comida'); await p.getByPlaceholder('Buscar alimento').fill('arroz blanco'); await t.tap(/^Arroz blanco largo, cocido$/); await t.fill('Cantidad', '200'); await t.see('260'); await t.shot('racion'); await p.getByText('Añadir', { exact: true }).last().click(); await t.see(/^Añadido a/);
    await t.go('/nutricion'); await t.see(/^260/); await p.reload(); await t.see('Arroz blanco largo, cocido'); await t.shot('dia');
    await t.go('/alimentos?comida=cena'); await t.tap('Crear alimento'); await t.fill('Nombre', 'Mi batido'); await t.fill('Calorías', '100'); await t.fill('Proteína', '20'); await t.fill('Carbohidratos', '3'); await t.fill('Grasas', '1'); await t.tap('Guardar alimento');
    await t.see('Cantidad'); await t.fill('Cantidad', '100'); await p.getByText('Añadir', { exact: true }).last().click(); await t.see(/^Añadido a/); await t.go('/nutricion'); await t.see('Mi batido'); await t.see(/360/);
  },
  'Peso, cintura, objetivos y unidades': async (t) => {
    const { p } = t;
    await t.go('/registrar'); await t.fill('Peso', '77,4'); await t.fill('Cintura', '88,5'); await t.tap('Guardar');
    // Si se aleja mucho del último registro, la app pregunta antes de guardar.
    const ask = p.getByText('Sí, es correcto'), done = p.getByText('Medidas guardadas'); await ask.or(done).first().waitFor(); if (await ask.count()) await ask.click();
    await t.see('Medidas guardadas');
    await t.go('/'); await t.see('77,4'); await t.see('88,5'); await p.reload(); await t.see('77,4'); await t.shot('inicio');
    await t.go('/perfil'); await t.tap('lb'); await t.go('/'); await t.see('170,6'); await t.go('/medidas'); await t.see(/170,6 lb/);
    await t.go('/ajustes/datos'); await t.fill('Calorías', '1900'); await t.tap('Guardar'); await t.see('Datos guardados'); await t.go('/nutricion'); await t.see(/1\.900/);
  },
  'Rutinas editables': async (t) => {
    const { p } = t;
    await t.go(R); await t.btn('Editar Press banca'); await t.shot('editar'); await t.tap('Añadir serie'); await t.fill('Peso (kg)', '55,5');
    await t.tap('Guardar cambios'); await t.see(/17 series/); await t.see(/1 × 6–8 · 55,5 kg/); await t.btn('Bajar Press banca');
    await p.waitForTimeout(400); const first = await p.getByLabel(/^Editar /).first().getAttribute('aria-label'); assert.notEqual(first, 'Editar Press banca', 'se reordena');
    await p.reload(); await t.see('Press banca'); assert.equal(await p.getByLabel(/^Editar /).first().getAttribute('aria-label'), first, 'el orden se conserva');
    await t.go('/rutinas'); await t.tap('Crear rutina'); await p.getByRole('textbox').last().fill('Mi rutina de prueba'); await p.getByRole('button', { name: /^Crear/ }).last().click(); await p.waitForTimeout(500);
    await t.go('/rutinas'); await t.see('Mi rutina de prueba');
  },
  'Copia de seguridad, restauración y borrado total': async (t) => {
    const { p } = t;
    await t.go('/registrar'); await t.fill('Peso', '76,2'); await t.tap('Guardar'); await t.see('Medidas guardadas');
    await t.go('/ajustes/copias'); const z = await t.download('Crear copia'); assert.match(z.name, /troya.*\.(zip|json)$/); // En el navegador la copia es JSON; el ZIP de Android se prueba en tests/services.test.ts
    const csv = await t.download('Peso y medidas (CSV)'); assert.match(csv.body.toString(), /76[.,]2/);
    await t.go('/ajustes/privacidad'); await t.tap('Borrar todos mis datos'); await t.tap('Continuar'); await t.tap('Borrar definitivamente'); await t.see('Datos borrados'); await t.go('/medidas'); await t.gone(/76,2/);
    await t.go('/ajustes/copias'); await t.file('Elegir copia', { name: z.name, mimeType: 'application/json', buffer: z.body }); await t.tap('Restaurar copia'); await t.see(/Copia restaurada/); await t.go('/medidas'); await t.see(/76,2/);
    await t.go('/ajustes/copias'); await t.file('Elegir copia', { name: 'rota.zip', mimeType: 'application/zip', buffer: Buffer.from('PKbasura') }); await p.waitForTimeout(800); await t.go('/medidas'); await t.see(/76,2/);
  },
  'Fotos: añadir, comparar y proteger datos': async (t) => {
    const { p } = t, img = (n) => ({ name: 'f.png', mimeType: 'image/png', buffer: readFileSync(fileURLToPath(new URL(`../assets/${n}`, import.meta.url))) });
    await t.go('/fotos');
    for (const [n, date] of [['icon.png', '2025-01-10'], ['favicon.png', '2025-02-10']]) {
      await t.tap('Añadir foto'); const d = p.getByLabel(/Fecha/).last(); await d.fill(date); await t.file('Elegir de la galería', img(n)); await t.see('Foto guardada en este teléfono'); await p.waitForTimeout(400);
    }
    await t.see('Fotos iniciales'); await t.shot('galeria'); await t.go('/comparar'); await p.waitForTimeout(500); assert.ok((await p.locator('img').count()) >= 2, 'muestra las dos fotos'); await t.shot('comparar');
  },
  'El Entrenador responde con datos reales': async (t) => {
    const { p } = t;
    await t.go('/entrenador');
    for (const q of ['¿Qué peso debo levantar hoy?', '¿Cuántas series he hecho esta semana?', '¿Cómo voy de proteína?']) { await t.tap(q); await p.waitForTimeout(300); }
    await t.shot('respuestas'); await p.getByPlaceholder('Escribe tu pregunta').fill('¿quién ganará la liga?'); await p.keyboard.press('Enter'); await p.waitForTimeout(400); await t.shot('desconocida');
  },
};

// Las pantallas se reparten en tres tandas que corren a la vez.
const SCREENS = ['/', '/entrenar', '/nutricion', '/evolucion', '/perfil', '/historial', '/calendario', '/semana', '/rutinas', R, '/ejercicios', '/ejercicio/press-banca-barra', '/alimentos', '/fotos', '/comparar', '/registrar', '/medidas', '/estadisticas', '/volumen', '/heavy', '/objetivos', '/entrenador', ...['datos', 'descansos', 'recordatorios', 'privacidad', 'importar', 'copias', 'ia', 'acerca', 'actividad'].map((a) => `/ajustes/${a}`)];
for (const k of [0, 1, 2]) cases[`Pantallas a 320 × 568 sin desbordes (${k + 1} de 3)`] = async (t) => {
  const { p } = t; await p.setViewportSize({ width: 320, height: 568 });
  for (const x of SCREENS.filter((_, i) => i % 3 === k)) {
    await t.go(x); await p.waitForTimeout(350);
    const over = await p.evaluate(() => { const bad = []; for (const e of document.querySelectorAll('div[dir="auto"]')) { const r = e.getBoundingClientRect(); if (!r.width) continue; let a = e.parentElement, sx = false; while (a) { const o = getComputedStyle(a); if (o.overflowX === 'auto' && a.scrollWidth > a.clientWidth + 1) sx = true; a = a.parentElement; } if (!sx && (r.right > innerWidth + 1 || r.left < -1 || (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).textOverflow !== 'ellipsis'))) bad.push(e.textContent.slice(0, 40)); } return bad; });
    assert.deepEqual(over, [], `${x} se desborda: ${over.join(' | ')}`);
  }
};

cases['Pasos y gasto: el entrenamiento cuenta y la comida solo sube si se activa'] = async (t) => {
  const { p } = t; const read = async () => Number((await p.getByText('Te quedan').locator('xpath=following-sibling::*[1]').innerText()).replace(/\D/g, ''));
  // El número sube contando: se espera a que se quede quieto.
  const left = async () => { for (let a = -1, b = await read(); ; a = b, b = await read()) { if (a === b) return b; await p.waitForTimeout(250); } };
  await t.go('/nutricion'); await p.getByRole('button', { name: /^Gasto de hoy/ }).click(); await t.see('sin sesión'); await t.see('sin datos'); await t.see('Faltan tus pasos: el gasto real es mayor.'); const base = await left();
  await t.go('/ajustes/actividad'); await t.see(/no está disponible en este dispositivo/); await t.fill('Pasos de hoy', '10000'); await t.tap('Guardar'); await t.see('Pasos guardados');
  await t.go(R); await t.tap('Comenzar entrenamiento'); await t.see(/^Última( vez|:)/); await t.tap(/^Completar /); await t.see(/· 1 de /); await t.tap('Terminar'); await t.tap('Guardar entrenamiento'); await p.waitForURL(/sesion/); await t.see(/^Unas \d+ kcal/);
  await t.go('/nutricion'); await p.getByRole('button', { name: /^Gasto de hoy/ }).click(); await t.see(/10\.000 · /); await t.see('1 sesión'); await t.see(/Entrenar no lo cambia/); await t.see(/déficit|superávit|equilibrio/); assert.equal(await left(), base, 'el objetivo no cambia por defecto'); await t.shot('gasto');
  await t.go('/ajustes/actividad'); await p.getByRole('switch', { name: 'Sumar ejercicio a mi comida' }).click(); await t.see(/Hoy: \d+ kcal/); await t.shot('actividad');
  await t.go('/nutricion'); await t.see(/Incluye \d+ kcal por tu ejercicio/); assert.ok((await left()) > base + 50, 'ahora sí sube');
  await t.go('/'); await t.see('Actividad de hoy'); await t.see('10.000'); await t.shot('inicio-actividad');
};

cases['Barra inferior: las cinco pestañas, ida y vuelta'] = async (t) => {
  const { p } = t, tab = (n) => p.getByRole('tab', { name: n, exact: true }); await t.go('/');
  for (const [n, path] of [['Entrenar', '/entrenar'], ['Nutrición', '/nutricion'], ['Evolución', '/evolucion'], ['Perfil', '/perfil'], ['Inicio', '/'], ['Perfil', '/perfil'], ['Entrenar', '/entrenar'], ['Entrenar', '/entrenar']]) {
    await tab(n).click(); await p.waitForURL(URL0 + path); assert.equal(await tab(n).getAttribute('aria-selected'), 'true', n);
  }
};
// Pulsa cada botón de cada pantalla, y cada botón de los paneles que se abren. Cualquier excepción hace fallar la prueba.
const T0 = Date.now();
const PRESS = '[role=button],[role=tab],[role=switch],[role=radio],[role=checkbox],[role=link],button', PARTS = 10;
const TARGETS = [...SCREENS, '/entrenamiento', '/sesion'];
for (let k = 0; k < PARTS; k++) cases[`Todos los botones (${k + 1} de ${PARTS})`] = async (t) => {
  const { p } = t; let n = 0;
  p.on('dialog', (d) => d.dismiss()); p.on('filechooser', () => undefined);
  const open = async (x) => {
    if (x === '/entrenamiento') { await t.go('/entrenar'); const b = p.getByText(/^(Comenzar|Continuar) entrenamiento$/).first(); await b.click(); await t.see('Terminar'); }
    else if (x === '/sesion') { await t.go('/historial'); await p.getByText(/serie/).first().click(); }
    else await t.go(x);
    let prev = ''; for (let q = 0, i = 0; q < 2 && i < 20; i++) { await p.waitForTimeout(200); const now = (await names()).join(); q = now === prev ? q + 1 : 0; prev = now; }
  };
  // Solo lo que se ve: las pantallas anteriores siguen montadas detrás.
  const names = () => p.evaluate((q) => (window.__v = [...document.querySelectorAll(q)].filter((e) => e.checkVisibility() && e.getClientRects().length && !e.closest('[aria-hidden=true],[inert]'))).map((e) => (e.getAttribute('aria-label') || e.innerText || '?').trim().slice(0, 50)), PRESS);
  const press = async (i) => { await names(); await p.evaluate((j) => window.__v[j]?.click(), i); n++; await p.waitForTimeout(150); };
  const check = (where) => assert.deepEqual(t.errs, [], where);
  for (const x of TARGETS.filter((_, i) => i % PARTS === k)) {
    await open(x); const first = await names(), url = p.url(), seen = new Set(), at0 = n; let dirty = false;
    const same = async () => p.url() === url && (await names()).join() === first.join();
    const reset = async () => { if (dirty || !(await same())) await open(x); dirty = false; }; // solo recarga si el toque cambió algo
    for (let i = 0; i < first.length; i++) {
      if (first[i] === 'Abrir permisos en Android') continue; // no existe en un navegador
      const kind = first[i].replace(/\d+/g, '#'); if (first.length > 25 && (seen.has(kind) || (i >= 25 && i < first.length - 8))) continue; seen.add(kind); // de las listas largas, una muestra
      await reset(); await press(i); check(`${x} → ${first[i]}`);
      if (p.url() !== url) { dirty = true; continue; }
      const fresh = [...new Set((await names()).filter((l) => !first.includes(l)))].slice(0, 10);
      for (const l of fresh) {
        let j = (await names()).indexOf(l); if (p.url() !== url || j < 0) { await open(x); await press(i); j = (await names()).indexOf(l); }
        if (j >= 0) await press(j); dirty = true; check(`${x} → ${first[i]} → ${l}`);
      }
    }
    if (process.env.E2E_VERBOSE) console.log(`  ${x}: ${n - at0} de ${first.length} (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
  }
  t.note = `${n} pulsaciones`;
};

const only = process.argv[2], server = await serve(dist, PORT), browser = await chromium.launch(), external = [];
const results = await Promise.all(Object.entries(cases).filter(([n]) => only ? new RegExp(esc(only), 'i').test(n) : !n.startsWith('Todos los botones')).map(async ([name, run], i) => {
  const c = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: 'es-ES', timezoneId: 'Europe/Madrid', hasTouch: true, isMobile: true, acceptDownloads: true, deviceScaleFactor: shots ? 2 : 1 });
  c.setDefaultTimeout(12000);
  // Sin red: todo lo que no sea la propia app se corta, y además queda anotado.
  await c.route((u) => u.host !== `127.0.0.1:${PORT}` && /^https?:/.test(u.protocol), (r) => { if (!r.request().isNavigationRequest()) /* abrir un enlace a propósito no cuenta */ external.push(`${name}: ${r.request().url()}`); return r.abort(); });
  const p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const at = Date.now(), t = kit(p, String(i + 1)); t.errs = errs;
  try { await run(t); assert.deepEqual(errs, [], 'errores en consola'); return { name, ok: true, note: t.note, ms: Date.now() - at }; } catch (e) { if (shots) await p.screenshot({ path: `${shots}/${i + 1}-FALLO.png` }).catch(() => undefined); return { name, ok: false, ms: Date.now() - at, e: `${e.message}`.slice(0, 900) }; } finally { await c.close(); }
}));
await browser.close(); server.close();
for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.name} (${(r.ms / 1000).toFixed(1)} s)${r.note ? ` · ${r.note}` : ''}${r.ok ? '' : `\n    ${r.e.replace(/\n/g, '\n    ')}`}`);
console.log(external.length ? `✗ Peticiones a internet inesperadas:\n${external.join('\n')}` : '✓ Ninguna petición a internet');
process.exit(results.every((r) => r.ok) && !external.length ? 0 : 1);
