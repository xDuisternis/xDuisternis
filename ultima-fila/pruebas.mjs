// Pruebas del corrector: node ultima-fila/pruebas.mjs
import assert from 'node:assert/strict';
import './corrector.js';
import './contenidos.js';
const { Corrector: C, Contenidos: K } = globalThis;
const cambio = (t, f) => { let s = t; for (const n of C.analizar(t, f).filter(n => n.propuesta != null).sort((a, b) => b.ini - a.ini)) s = s.slice(0, n.ini) + n.propuesta + s.slice(n.fin); return s; };
const reglas = (t, f) => C.analizar(t, f).map(n => n.regla);

// Corrige
for (const [mal, bien] of [
  ['Una pelicula que a sido dirigida por Kubrik.', 'Una película que ha sido dirigida por Kubrick.'],
  ['La actuacion y la fotografia.', 'La actuación y la fotografía.'],
  ['El publico y la critica.', 'El público y la crítica.'],
  ['Pienso de que habían muchas escenas.', 'Pienso que había muchas escenas.'],
  ['Es mas triste para mi, creo.', 'Es más triste para mí, creo.'],
  ['La primer escena está grabada en Roma.', 'La primera escena está rodada en Roma.'],
  ['que bonito!', '¡que bonito!'], ['¡que bonito!', '¡qué bonito!'],
  ['No hay ruido , solo luz.. y ya.', 'No hay ruido, solo luz… y ya.']
]) assert.equal(cambio(mal), bien);
assert.equal(cambio('Vi Tiburón de niño.', { pelicula: 'Tiburón' }), 'Vi *Tiburón* de niño.');

// Nombres contrastados con la ficha
const peli = { equipo: [['Dirección', ['Pedro Almodóvar']], ['Reparto', ['Penélope Cruz', 'Sigourney Weaver', 'Lola Dueñas']]] };
assert.equal(cambio('Almodovar filma a Sigourny Waever.', { peli }), 'Almodóvar filma a Sigourney Weaver.');
assert.deepEqual(reglas('Almodóvar mira a Cruz y a Lola Dueñas en La Mancha. Cuando Pedro calla, Lolita canta.', { peli }), []);

// Enseña
assert.ok(reglas('Es una obra maestra que no te deja indiferente.').filter(r => r === 'cliche').length === 2);
assert.ok(reglas('Al final se descubre que el asesino es él.').includes('spoiler'));
assert.ok(!reglas('Al final se descubre que el asesino es él.', { spoilers: true }).includes('spoiler'));
assert.deepEqual(reglas('Es una obra maestra.', { ignoradas: ['cliche|obra maestra'] }), []);

// No molesta: frases correctas sin notas de lengua
for (const t of ['Va a ver a su madre.', 'Él critica la obra y yo publico mis notas.', 'La mansión y las pasiones.', 'Se limita a mirar… y calla.', 'Mission: Impossible y Fiction.', 'D. W. Griffith, plan B, siglo XX.', 'El guion lo firma etc. y nada más.', 'Ella sabía que la seria era yo.'])
  assert.deepEqual(C.analizar(t).filter(n => n.tipo === 'lengua').map(n => n.cita), [], t);

// La crítica de ejemplo y los «después» de las lecciones pasan limpios
assert.deepEqual(C.analizar(K.COMENTADA.partes.map(p => p[0]).join('\n\n'), { pelicula: 'Tiburón' }).map(n => n.cita), []);
for (const l of K.LECCIONES) assert.deepEqual(C.analizar(l.despues).map(n => n.cita), [], l.id);
console.log('Todo en orden.');
