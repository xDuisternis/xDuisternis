/* Conector de CreatorPulse para Cloudflare Workers.
   Guarda tus permisos en el servidor y entrega a la app las cifras de tus cuatro redes.
   Solo lee: no publica, no borra y no cambia nada en tus cuentas.

   Variables (Settings, Variables and Secrets, tipo Secret):
     PASS                     contraseña que inventas tú y escribes en la app
     YT_KEY, YT_CHANNEL       clave de YouTube Data API v3 y tu canal (@nombre o UC...)
     IG_TOKEN                 token de Instagram (API con inicio de sesión de Instagram)
     FB_TOKEN, FB_PAGE        token de Facebook y, si llevas varias páginas, el id de la tuya
     TT_KEY, TT_SECRET        client key y client secret de TikTok
   Enlace KV (Bindings): DATOS
   Pon solo las redes que uses. */

const J = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '86400' };
const HTML = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' };
const DAY = 864e5;

class Fallo extends Error { constructor(code, detail) { super(code); this.code = code; this.detail = detail; } }
const num = x => (x == null || Number.isNaN(Number(x)) ? null : Number(x));
const short = t => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 90);

async function call(url, opt) {
  let r; try { r = await fetch(url, opt); } catch { throw new Fallo('down'); }
  const o = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, o };
}
/* Comparación que tarda lo mismo acierte o no */
async function same(a, b) {
  const h = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0;
}
async function sign(text, key) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ── YouTube: datos públicos con clave de API ── */
async function youtube(env) {
  if (!env.YT_KEY || !env.YT_CHANNEL) return null;
  const get = async (path, q) => {
    const { ok, status, o } = await call('https://www.googleapis.com/youtube/v3/' + path + '?' + new URLSearchParams({ ...q, key: env.YT_KEY }));
    if (ok) return o.items || [];
    const why = JSON.stringify(o.error || {}); throw new Fallo(/quota|RATE_LIMIT/i.test(why) ? 'quota' : status === 404 ? 'none' : status < 500 ? 'token' : 'down');
  };
  const c = env.YT_CHANNEL.trim(), ch = (await get('channels', { part: 'snippet,statistics,contentDetails', ...(/^UC[\w-]{22}$/.test(c) ? { id: c } : { forHandle: c }) }))[0];
  if (!ch) throw new Fallo('account');
  const up = await get('playlistItems', { part: 'contentDetails', maxResults: '50', playlistId: ch.contentDetails.relatedPlaylists.uploads }).catch(e => { if (e.code === 'none') return []; throw e; });
  const v = up.length ? await get('videos', { part: 'snippet,statistics', maxResults: '50', id: up.map(i => i.contentDetails.videoId).join(',') }) : [];
  const st = ch.statistics || {};
  return {
    network: 'youtube', id: ch.id, title: ch.snippet.title, created: ch.snippet.publishedAt, followers: st.hiddenSubscriberCount ? null : num(st.subscriberCount), total_views: num(st.viewCount),
    posts: v.map(x => ({ id: x.id, title: short(x.snippet.title), at: x.snippet.publishedAt, views: num(x.statistics.viewCount), likes: num(x.statistics.likeCount), comments: num(x.statistics.commentCount) })),
  };
}

/* ── Meta: Instagram y Facebook ── */
async function meta(host, path, q, token) {
  const { ok, o } = await call(host + path + '?' + new URLSearchParams({ ...q, access_token: token }));
  if (ok) return o;
  const e = o.error || {}; throw new Fallo(e.code === 190 || e.code === 102 ? 'token' : [4, 17, 32, 613].includes(e.code) ? 'quota' : e.code === 10 || (e.code >= 200 && e.code < 300) ? 'scope' : e.code === 100 ? 'field' : 'down');
}
const metric = (o, name) => { const m = ((o && o.data) || []).find(x => x.name === name); return m ? num(m.values && m.values[0] ? m.values[0].value : m.total_value && m.total_value.value) : null; };

async function instagram(env) {
  if (!env.IG_TOKEN) return null;
  const host = 'https://graph.instagram.com/';
  /* El token dura 60 días: se renueva solo cada semana y se guarda en DATOS */
  const seed = await sign('ig', env.IG_TOKEN); let s = env.DATOS ? await env.DATOS.get('ig', 'json') : null;
  if (!s || s.seed !== seed) s = { seed, token: env.IG_TOKEN, at: 0 };
  if (env.DATOS && Date.now() - s.at > 7 * DAY && Date.now() - (s.tried || 0) > DAY) {
    try { const r = await meta(host, 'refresh_access_token', { grant_type: 'ig_refresh_token' }, s.token); if (r.access_token) s = { seed, token: r.access_token, at: Date.now() }; } catch { s.tried = Date.now(); }   // recién creado aún no se puede renovar
    await env.DATOS.put('ig', JSON.stringify(s));
  }
  const me = await meta(host, 'me', { fields: 'user_id,username,followers_count' }, s.token), base = 'id,caption,timestamp,like_count,comments_count';
  let list, extra = {};
  try { list = (await meta(host, 'me/media', { fields: base + ',insights.metric(views,saved,shares)', limit: '25' }, s.token)).data || []; }
  catch (e) {
    if (e.code === 'token' || e.code === 'quota') throw e;
    /* Una sola publicación sin estadísticas tumba la consulta conjunta: se piden de una en una */
    list = (await meta(host, 'me/media', { fields: base, limit: '25' }, s.token)).data || [];
    await Promise.all(list.slice(0, 12).map(async p => { extra[p.id] = await meta(host, p.id + '/insights', { metric: 'views,saved,shares' }, s.token).catch(() => null); }));
  }
  return {
    network: 'instagram', id: String(me.user_id || me.id), title: '@' + me.username, followers: num(me.followers_count), total_views: null,
    posts: list.map(p => { const i = p.insights || extra[p.id]; return { id: p.id, title: short(p.caption) || 'Publicación', at: p.timestamp, views: metric(i, 'views'), likes: num(p.like_count), comments: num(p.comments_count), saves: metric(i, 'saved'), shares: metric(i, 'shares') }; }),
  };
}

async function facebook(env) {
  if (!env.FB_TOKEN) return null;
  const host = 'https://graph.facebook.com/'; let token = env.FB_TOKEN;
  /* Sirve un token de página o uno de usuario: con el de usuario se busca el de la página */
  const mine = await meta(host, 'me/accounts', { fields: 'id,name,access_token', limit: '100' }, token).catch(e => { if (e.code === 'token' || e.code === 'quota' || e.code === 'down') throw e; return null; });
  if (mine && mine.data && mine.data.length) { const p = env.FB_PAGE ? mine.data.find(x => x.id === env.FB_PAGE.trim()) : mine.data[0]; if (!p) throw new Fallo('account'); token = p.access_token; }
  const me = await meta(host, 'me', { fields: 'id,name,followers_count' }, token).catch(e => { throw e.code === 'field' ? new Fallo('account') : e; });
  const base = 'id,message,created_time,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)', ask = f => meta(host, me.id + '/posts', { fields: f, limit: '25' }, token);
  const list = (await ask(base + ',insights.metric(post_media_view)').catch(e => { if (e.code === 'token' || e.code === 'quota') throw e; return ask(base); })).data || [];
  const sum = x => num(x && x.summary && x.summary.total_count);
  return {
    network: 'facebook', id: me.id, title: me.name, followers: num(me.followers_count), total_views: null,
    posts: list.map(p => ({ id: p.id, title: short(p.message) || 'Publicación', at: p.created_time, views: metric(p.insights, 'post_media_view'), likes: sum(p.reactions), comments: sum(p.comments), shares: p.shares ? num(p.shares.count) : 0 })),
  };
}

/* ── TikTok: inicio de sesión propio, porque su token caduca cada día ── */
async function ttToken(env, body) {
  const { o } = await call('https://open.tiktokapis.com/v2/oauth/token/', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_key: env.TT_KEY, client_secret: env.TT_SECRET, ...body }) });
  if (!o.access_token) throw new Fallo(o.error ? 'login' : 'down', o.error);
  const t = { access: o.access_token, until: Date.now() + (o.expires_in - 600) * 1e3, refresh: o.refresh_token };
  await env.DATOS.put('tt', JSON.stringify(t)); return t;
}
async function tiktok(env) {
  if (!env.TT_KEY || !env.TT_SECRET) return null;
  if (!env.DATOS) throw new Fallo('kv');
  let t = await env.DATOS.get('tt', 'json'); if (!t) throw new Fallo('login');
  if (Date.now() > t.until) t = await ttToken(env, { grant_type: 'refresh_token', refresh_token: t.refresh });
  const ask = async (path, opt = {}) => {
    const { ok, o } = await call('https://open.tiktokapis.com/v2/' + path, { ...opt, headers: { authorization: 'Bearer ' + t.access, 'content-type': 'application/json' } }), c = o.error && o.error.code;
    if (ok && (!c || c === 'ok')) return o.data || {};
    throw new Fallo(/token/.test(c || '') ? 'login' : /scope/.test(c || '') ? 'scope' : /rate/.test(c || '') ? 'quota' : 'down');
  };
  const [u, l] = await Promise.all([ask('user/info/?fields=open_id,display_name,follower_count'), ask('video/list/?fields=id,title,create_time,view_count,like_count,comment_count,share_count', { method: 'POST', body: '{"max_count":20}' })]);
  return {
    network: 'tiktok', id: u.user.open_id, title: u.user.display_name, followers: num(u.user.follower_count), total_views: null,
    posts: (l.videos || []).map(v => ({ id: String(v.id), title: short(v.title) || 'Vídeo', at: new Date(v.create_time * 1e3).toISOString(), views: num(v.view_count), likes: num(v.like_count), comments: num(v.comment_count), shares: num(v.share_count) })),
  };
}

const NETS = { youtube, instagram, tiktok, facebook };
let memo = { at: 0, body: '' };                                            // evita repetir consultas si recargas la app

async function snapshot(env) {
  if (Date.now() - memo.at < 25e3 && memo.env === env.PASS) return memo.body;
  const accounts = [], errors = {};
  await Promise.all(Object.entries(NETS).map(async ([k, f]) => { try { const a = await f(env); if (a) accounts.push(a); else errors[k] = 'off'; } catch (e) { errors[k] = e.code || 'down'; } }));
  const body = JSON.stringify({ at: new Date().toISOString(), poll: 60, accounts, errors });
  if (accounts.length) memo = { at: Date.now(), body, env: env.PASS };
  return body;
}
const page = (t, m, s = 200) => new Response('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + t + '</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;background:#09090B;color:#F4F2EC;font:17px/1.5 system-ui;text-align:center"><h1 style="font-size:26px;margin:0 0 8px">' + t + '</h1><p style="margin:0;color:#ABAAA5">' + m + '</p>', { status: s, headers: HTML });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), back = u.origin + '/tiktok/vuelta';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET') return new Response(null, { status: 405, headers: CORS });
    if (!env.PASS || env.PASS.length < 8) return new Response('{"error":"nopass"}', { status: 503, headers: { ...J, ...CORS } });

    if (u.pathname === '/api/v1/snapshot') {
      const k = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!await same(k, env.PASS)) return new Response('{"error":"pass"}', { status: 401, headers: { ...J, ...CORS } });
      return new Response(await snapshot(env), { headers: { ...J, ...CORS } });
    }
    if (u.pathname === '/tiktok/entrar') {
      /* La app firma el enlace con la contraseña: caduca en 10 minutos y no la enseña */
      const t = u.searchParams.get('t') || '', s = u.searchParams.get('s') || '';
      if (!(Math.abs(Date.now() - Number(t)) < 6e5) || !await same(s, await sign('tt' + t, env.PASS))) return page('Enlace caducado', 'Vuelve a la app y pulsa otra vez Entrar en TikTok.', 403);
      if (!env.TT_KEY || !env.TT_SECRET || !env.DATOS) return page('Falta configurar TikTok', 'El conector necesita TT_KEY, TT_SECRET y el enlace KV llamado DATOS.', 503);
      const now = String(Date.now());
      return Response.redirect('https://www.tiktok.com/v2/auth/authorize/?' + new URLSearchParams({ client_key: env.TT_KEY, response_type: 'code', scope: 'user.info.basic,user.info.stats,video.list', redirect_uri: back, state: now + '.' + await sign('st' + now, env.PASS) }), 302);
    }
    if (u.pathname === '/tiktok/vuelta') {
      const [t, s] = (u.searchParams.get('state') || '').split('.'), code = u.searchParams.get('code');
      if (!s || !(Date.now() - Number(t) < 9e5) || !await same(s, await sign('st' + t, env.PASS))) return page('No se ha podido entrar', 'El permiso ha caducado. Empieza otra vez desde la app.', 403);
      if (!code) return page('Permiso cancelado', 'TikTok no ha dado acceso. Puedes repetirlo desde la app.', 400);
      try { await ttToken(env, { grant_type: 'authorization_code', code, redirect_uri: back }); memo.at = 0; return page('TikTok conectado', 'Ya puedes cerrar esta pestaña y volver a CreatorPulse.'); }
      catch { return page('No se ha podido entrar', 'TikTok ha rechazado la conexión. Revisa TT_KEY, TT_SECRET y la dirección de vuelta.', 502); }
    }
    return page('Conector de CreatorPulse', 'Funciona. Escribe esta dirección en la app, en Datos.');
  },
};
