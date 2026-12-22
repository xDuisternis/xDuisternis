import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { askClaude, createApp } from './server.mjs';
const token = 'x'.repeat(32), body = { question: '¿Voy bien?', context: 'Peso: 78 kg', local: 'Vas bien.' };
let s, url, seen = [];
before(async () => { s = createApp({ token, dailyLimit: 2, ask: async (x) => { seen.push(x); return 'Sí.'; } }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); url = `http://127.0.0.1:${s.address().port}`; });
after(() => s.close());
const post = (b, t = token) => fetch(`${url}/coach`, { method: 'POST', headers: { authorization: `Bearer ${t}` }, body: typeof b === 'string' ? b : JSON.stringify(b) });
test('rechaza códigos incorrectos y entradas no válidas sin llamar a la IA', async () => {
  assert.equal((await post(body, 'malo')).status, 401); assert.equal((await post('{')).status, 400); assert.equal((await post({ ...body, question: '' })).status, 400);
  assert.equal((await post({ ...body, context: 'a'.repeat(13_000) })).status, 400); assert.equal((await post('a'.repeat(40_000))).status, 413); assert.equal((await fetch(url)).status, 404); assert.equal(seen.length, 0);
});
test('responde y respeta el límite diario', async () => {
  const r = await post(body); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { text: 'Sí.' }); assert.deepEqual(seen[0], body);
  assert.equal((await post(body)).status, 200); assert.equal((await post(body)).status, 429);
});
test('exige un código largo', () => assert.throws(() => createApp({ token: 'corto', ask: async () => '' })));
test('arma la petición y maneja un rechazo', async () => {
  let sent; const client = (r) => ({ beta: { messages: { create: async (p) => { sent = p; return r; } } } });
  assert.equal(await askClaude(client({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: ' Hola ' }] }), body), 'Hola');
  assert.match(sent.messages[0].content, /Peso: 78 kg/); assert.match(await askClaude(client({ stop_reason: 'refusal', content: [] }), body), /No puedo responder/);
});
