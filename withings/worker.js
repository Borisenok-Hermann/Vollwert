/* Vitamika. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten, siehe LICENSE. */
// Zwischenstation zu Withings für einen Cloudflare Worker.
// Withings erlaubt keine Abrufe aus dem Browser und verlangt ein Geheimnis. Beides erledigt dieser Worker.
// Er speichert nichts: Der Zugang liegt nur im Gerät, die Messwerte laufen nur durch.
// Einstellungen im Worker: CLIENT_ID und CLIENT_SECRET (als Geheimnis), beide aus dem Withings-Entwicklerbereich.
const APP = 'https://borisenok-hermann.github.io', API = 'https://wbsapi.withings.net';
const KOPF = {'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff'};
const CORS = {'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', Vary: 'Origin'};
const json = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {...KOPF, ...CORS, 'Content-Type': 'application/json; charset=utf-8'}});
const seite = (titel, inhalt, status = 200, extra = {}) => {
  const n = crypto.randomUUID();
  return new Response(`<!DOCTYPE html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titel}</title><style nonce="${n}">:root{color-scheme:light dark}body{font:17px/1.5 -apple-system,system-ui,sans-serif;max-width:480px;margin:auto;padding:32px 20px;background:light-dark(#f6f1f6,#0d070b);color:light-dark(#1c1016,#f9f3f6)}h1{font-size:28px;line-height:1.15}textarea,button{width:100%;box-sizing:border-box;font:inherit;border:0;border-radius:18px;padding:14px}textarea{height:96px;font-size:14px;background:light-dark(#fff,#2a1d25);color:inherit}button{margin-top:12px;background:#0f50c8;color:#fff;font-weight:600;min-height:52px}</style><h1>${titel}</h1>${inhalt.replaceAll('<script>', `<script nonce="${n}">`)}</html>`,
    {status, headers: {...KOPF, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${n}'; script-src 'nonce-${n}'; frame-ancestors 'none'; base-uri 'none'`, ...extra}});
};
class Fehler extends Error { constructor(art, status, text = '') { super(art); this.art = art; this.status = status; this.text = String(text).slice(0, 160); } }
async function ruf(pfad, daten, token) {
  const a = await fetch(API + pfad, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded', ...(token ? {Authorization: 'Bearer ' + token} : {})}, body: new URLSearchParams(daten)});
  if (!a.ok) throw new Fehler(a.status >= 500 || a.status === 429 ? 'pause' : 'withings', a.status);
  const j = await a.json(); if (j.status !== 0) throw new Fehler(j.status === 601 ? 'pause' : 'withings', j.status, j.error);
  return j.body;
}
const zugang = (env, d) => ruf('/v2/oauth2', {action: 'requesttoken', client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET, ...d});
// Prüft Client ID und Secret mit einer signierten Anfrage: true passt, false passt nicht, null unklar
async function geheimPasst(env) {
  try {
    const timestamp = String(Math.floor(Date.now() / 1000)), k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.CLIENT_SECRET), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
    const s = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(['getnonce', env.CLIENT_ID, timestamp].join(',')));
    await ruf('/v2/signature', {action: 'getnonce', client_id: env.CLIENT_ID, timestamp, signature: [...new Uint8Array(s)].map(b => b.toString(16).padStart(2, '0')).join('')}); return true;
  } catch (e) { console.log('geheim', e.status, e.text); return e.status === 342 || /signature|secret/i.test(e.text ?? '') ? false : null; }
}
const sicher = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Holt alle Seiten einer Liste
async function alle(pfad, daten, token, feld) {
  const l = []; let offset = 0, zone;
  for (let i = 0; i < 12; i++) { const b = await ruf(pfad, offset ? {...daten, offset} : daten, token); l.push(...(b[feld] ?? [])); zone ??= b.timezone; if (!b.more || !b.offset) break; offset = b.offset; }
  return {l, zone};
}
async function holen(token, von, bis) {
  const T = {}, tag = d => T[d] ??= {}, fehler = [], O2 = [], NACHT = {}, KURVE = []; let zone, alt = 0; const bereich = {startdateymd: von, enddateymd: bis};
  const teile = {
    async aktiv() { const {l} = await alle('/v2/measure', {action: 'getactivity', ...bereich, data_fields: 'steps,distance,elevation,moderate,intense,hr_average,hr_min,hr_max'}, token, 'activities'); for (const a of l) { zone ??= a.timezone; if (a.hr_min > 0) tag(a.date).pmin = a.hr_min; if (a.hr_max > 0) tag(a.date).pmax = a.hr_max; if (a.steps > 0) tag(a.date).schritte = Math.max(tag(a.date).schritte ?? 0, a.steps); if (a.hr_average > 0) tag(a.date).puls = a.hr_average; const mehr = (k, w) => { if (w > 0) tag(a.date)[k] = Math.max(tag(a.date)[k] ?? 0, w); }; mehr('strecke', a.distance / 1000); mehr('etagen', a.elevation); mehr('aktiv', ((a.moderate || 0) + (a.intense || 0)) / 60); } },
    async schlaf() {
      const {l} = await alle('/v2/sleep', {action: 'getsummary', ...bereich, data_fields: 'total_sleep_time,lightsleepduration,deepsleepduration,remsleepduration,hr_average,hr_min,sleep_score,wakeupduration,wakeupcount,sleep_latency,rr_average,chest_movement_rate_wellness_average'}, token, 'series'), lang = {};
      for (const s of l) { const d = s.data ?? {}, dauer = d.total_sleep_time || (d.lightsleepduration || 0) + (d.deepsleepduration || 0) + (d.remsleepduration || 0); if (!(dauer > 0)) continue; const t = tag(s.date); t.schlaf = (t.schlaf ?? 0) + dauer / 3600; if (d.deepsleepduration > 0) t.tief = (t.tief ?? 0) + d.deepsleepduration / 3600; if (dauer > (lang[s.date] ?? 0)) { lang[s.date] = dauer; if (d.hr_average > 0) t.nacht = d.hr_average; for (const [k, w] of [['punkte', d.sleep_score], ['leicht', d.lightsleepduration / 3600], ['rem', d.remsleepduration / 3600], ['wach', d.wakeupduration / 60], ['wachn', d.wakeupcount], ['einschl', d.sleep_latency / 60], ['atem', d.rr_average || d.chest_movement_rate_wellness_average]]) if (w > 0) t[k] = w; else delete t[k]; if (s.startdate > 0 && s.enddate > s.startdate) NACHT[s.date] = [s.startdate, s.enddate]; } }
    },
    async messung() {
      const s = Date.parse(von + 'T00:00:00Z') / 1000 - 86400, e = Math.min(Date.parse(bis + 'T00:00:00Z') / 1000 + 2 * 86400, Math.floor(Date.now() / 1000));
      const {l, zone: mz} = await alle('/measure', {action: 'getmeas', meastypes: '1,9,10,54,71,123', category: 1, startdate: s, enddate: e}, token, 'measuregrps');
      const f = new Intl.DateTimeFormat('en-CA', {timeZone: mz || 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'}), N = {1: 'kg', 9: 'rrd', 10: 'rrs', 71: 'temp', 123: 'vo2'};
      for (const g of l.sort((a, b) => a.date - b.date)) { if (g.attrib === 1) continue; const d = f.format(new Date(g.date * 1000)); if (d < von || d > bis) continue; for (const m of g.measures ?? []) if (m.type === 54) O2.push({z: g.date, d, w: m.value * 10 ** m.unit}); else if (N[m.type]) tag(d)[N[m.type]] = m.value * 10 ** m.unit; } // attrib 1: Withings ist unsicher, wer gemessen hat
    }
  };
  await Promise.all(Object.entries(teile).map(async ([k, f]) => { try { await f(); } catch (e) { fehler.push(k); if (e.status === 401) alt++; console.log(k, e.art ?? e.message, e.status ?? ''); } }));
  if (alt === 3) throw new Fehler('alt', 401); // Zugriffsschlüssel abgelaufen
  // Einzelne Pulsmessungen der letzten drei Tage: füllen Lücken im Tageswert und liefern den jüngsten Puls. Withings gibt je Abruf höchstens 24 Stunden heraus.
  if (Date.parse(bis + 'T00:00:00Z') > Date.now() - 2 * 864e5) try {
    const jetzt = Math.floor(Date.now() / 1000), f = new Intl.DateTimeFormat('en-CA', {timeZone: zone || 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'}), P = {}; let neu = 0;
    const l = await Promise.all([0, 1, 2].map(i => ruf('/v2/measure', {action: 'getintradayactivity', startdate: jetzt - (i + 1) * 86400, enddate: jetzt - i * 86400, data_fields: 'heart_rate'}, token)));
    for (const b of l) for (const [z, m] of Object.entries(b.series ?? {})) if (m.heart_rate > 0) { const d = f.format(new Date(z * 1000)); if (d < von || d > bis) continue; (P[d] ??= new Map()).set(z, m.heart_rate); if (+z >= jetzt - 86400) KURVE.push([+z, m.heart_rate]); if (+z > neu) { neu = +z; for (const k in T) { delete T[k].letzt; delete T[k].letztt; } Object.assign(tag(d), {letzt: m.heart_rate, letztt: Math.floor(z / 60)}); } }
    for (const d in P) { const w = [...P[d].values()], t = tag(d); if (w.length < 3) continue; t.puls ??= w.reduce((a, b) => a + b, 0) / w.length; t.pmin ??= Math.min(...w); t.pmax ??= Math.max(...w); }
  } catch (e) { console.log('puls', e.status ?? e.message, e.text ?? ''); }
  // Sauerstoff, den die Uhr von selbst misst, und EKG-Liste: gibt Withings nicht in jedem Zugang heraus, deshalb einzeln und ohne Abbruch
  if (Date.parse(bis + 'T00:00:00Z') > Date.now() - 2 * 864e5) try {
    const jetzt = Math.floor(Date.now() / 1000), f = tagIn(zone);
    for (const b of await Promise.all([0, 1, 2].map(i => ruf('/v2/measure', {action: 'getintradayactivity', startdate: jetzt - (i + 1) * 86400, enddate: jetzt - i * 86400, data_fields: 'spo2_auto'}, token)))) for (const [z, m] of Object.entries(b.series ?? {})) if (m.spo2_auto > 0) O2.push({z: +z, d: f(z), w: m.spo2_auto, auto: true});
  } catch (e) { console.log('spo2', e.status ?? e.message, e.text ?? ''); }
  // Wie in der Withings-App zählt die jüngste Messung des Tages. Uhrzeit, kleinster und größter Wert gehen mit.
  for (const m of O2.sort((a, b) => a.z - b.z)) { if (!(m.w > 0) || m.d < von || m.d > bis) continue; const t = tag(m.d); t.spo2 = m.w; t.spo2t = Math.floor(m.z / 60); t.spo2a = Math.min(t.spo2a ?? 200, m.w); t.spo2b = Math.max(t.spo2b ?? 0, m.w); }
  // Sauerstoff im Schlaf: wie in der Withings-App der Durchschnitt aller Messungen der Nacht. Fehlen die Einzelwerte, zählt ein Wert zum Aufwachen.
  for (const d in NACHT) {
    const [a, b] = NACHT[d], fertig = O2.filter(m => !m.auto && Math.abs(m.z - b) <= 300).pop(), l = a >= Date.now() / 1000 - 3 * 86400 ? O2.filter(m => m.auto && m.w > 0 && m.z >= a && m.z <= b) : [];
    const w = l.length ? l.reduce((x, m) => x + m.w, 0) / l.length : fertig?.w; if (w > 0) Object.assign(tag(d), {o2n: Math.round(w), o2nt: Math.floor(b / 60)});
  }
  // Trainings und die Schlafphasen der letzten beiden Nächte: Fehlt etwas davon, kommt der Rest trotzdem an
  try {
    const f = tagIn(zone), {l} = await alle('/v2/measure', {action: 'getworkouts', ...bereich, data_fields: 'distance,steps,hr_average,pause_duration'}, token, 'series');
    for (const g of l) { const d = f(g.startdate), min = (g.enddate - g.startdate - (g.data?.pause_duration || 0)) / 60; if (!(min >= 1) || g.category === 128 || d < von || d > bis) continue; (tag(d).tr ??= []).push({k: g.category, z: Math.floor(g.startdate / 60), n: Math.round(min), m: Math.round(g.data?.distance || 0), s: Math.round(g.data?.steps || 0), hf: Math.round(g.data?.hr_average || 0)}); }
  } catch (e) { console.log('training', e.status ?? e.message, e.text ?? ''); }
  await Promise.all(Object.keys(NACHT).sort().slice(-2).map(async d => {
    try {
      const [a, b] = NACHT[d], r = await ruf('/v2/sleep', {action: 'get', startdate: a, enddate: b, data_fields: 'hr'}, token), ph = [];
      for (const g of (r.series ?? []).filter(g => g.state >= 0 && g.enddate > g.startdate && g.startdate < b && g.enddate > a).sort((x, y) => x.startdate - y.startdate)) { const v = Math.max(0, Math.round((g.startdate - a) / 60)), n = Math.round((Math.min(b, g.enddate) - Math.max(a, g.startdate)) / 60), o = ph.at(-1); if (n < 1) continue; if (o && o[2] === g.state && v <= o[0] + o[1] + 1) o[1] = Math.max(o[1], v + n - o[0]); else ph.push([v, n, g.state]); }
      if (ph.length) Object.assign(tag(d), {ph: ph.slice(0, 200), phz: Math.floor(a / 60), phn: Math.round((b - a) / 60)});
    } catch (e) { console.log('phasen', e.status ?? e.message, e.text ?? ''); }
  }));
  // Pulskurve der letzten 24 Stunden, Schnitt je 10 Minuten
  const K = new Map(); for (const [z, w] of KURVE) { const m = Math.floor(z / 600) * 10, x = K.get(m) ?? [0, 0]; K.set(m, [x[0] + w, x[1] + 1]); }
  const kurve = [...K].sort((a, b) => a[0] - b[0]).map(([m, [w, n]]) => [m, Math.round(w / n)]);
  let ekg = {ok: true};
  try {
    const f = tagIn(zone), {l} = await alle('/v2/heart', {action: 'list', startdate: Date.parse(von + 'T00:00:00Z') / 1000 - 86400, enddate: Math.floor(Date.now() / 1000)}, token, 'series');
    for (const g of l) { const d = f(g.timestamp); if (!g.ecg?.signalid || d < von || d > bis) continue; (tag(d).ekg ??= []).push({id: g.ecg.signalid, z: Math.floor(g.timestamp / 60), hf: g.heart_rate > 0 ? g.heart_rate : null, a: [0, 1, 2].includes(g.ecg.afib) ? g.ecg.afib : null}); }
  } catch (e) { ekg = {ok: false, nr: Number(e.status) || 0}; console.log('ekg', e.status ?? e.message, e.text ?? ''); }
  return {tage: T, fehler, ekg, kurve, v: 7};
}
const tagIn = zone => { const f = new Intl.DateTimeFormat('en-CA', {timeZone: zone || 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'}); return z => f.format(new Date(z * 1000)); };
const PFADE = ['/zugang', '/daten', '/ekg'], TAG = /^\d{4}-\d\d-\d\d$/;
export default {
  async fetch(r, roh) {
    const env = {CLIENT_ID: (roh.CLIENT_ID ?? '').trim(), CLIENT_SECRET: (roh.CLIENT_SECRET ?? '').trim()}; // Leerzeichen vom Kopieren stören sonst
    const u = new URL(r.url), rueck = u.origin + '/callback';
    if (r.method === 'HEAD') return new Response(null, {headers: KOPF});
    if (r.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS});
    if (!env.CLIENT_ID || !env.CLIENT_SECRET) return PFADE.includes(u.pathname) ? json({fehler: 'einrichtung'}, 500) : seite('Fast fertig', `<p>Die Zwischenstation läuft. Es fehlen noch CLIENT_ID und CLIENT_SECRET aus dem Withings-Entwicklerbereich.</p><p>Die Callback-Adresse für Withings:</p><textarea readonly>${rueck}</textarea>`);
    if (u.pathname === '/start') {
      const state = crypto.randomUUID();
      return new Response(null, {status: 302, headers: {...KOPF, Location: 'https://account.withings.com/oauth2_user/authorize2?' + new URLSearchParams({response_type: 'code', client_id: env.CLIENT_ID, scope: 'user.metrics,user.activity', redirect_uri: rueck, state}), 'Set-Cookie': `state=${state}; Path=/callback; Max-Age=900; HttpOnly; Secure; SameSite=Lax`}});
    }
    if (u.pathname === '/callback' && u.searchParams.has('code')) {
      const state = /(?:^|;\s*)state=([\w-]+)/.exec(r.headers.get('Cookie') ?? '')?.[1];
      if (!state || state !== u.searchParams.get('state')) return seite('Bitte noch einmal', '<p>Die Anmeldung ist abgelaufen. Geh zurück zu Vitamika und tippe wieder auf „Bei Withings anmelden“.</p>', 400);
      try {
        const b = await zugang(env, {grant_type: 'authorization_code', code: u.searchParams.get('code'), redirect_uri: rueck});
        if (!/^[\w.-]+$/.test(b.refresh_token)) throw new Fehler('withings', 0);
        return seite('Verbunden', `<p>Kopiere den Code und füge ihn in Vitamika ein. Gib ihn niemandem, er öffnet deine Messwerte.</p><textarea id="c" readonly>${b.refresh_token}</textarea><button id="k">Code kopieren</button><script>k.onclick=async()=>{try{await navigator.clipboard.writeText(c.value)}catch{c.select();document.execCommand('copy')}k.textContent='Kopiert. Jetzt zurück zu Vitamika.'}</script>`, 200, {'Set-Cookie': 'state=; Path=/callback; Max-Age=0; HttpOnly; Secure; SameSite=Lax'});
      } catch (e) {
        console.log('callback', e.status, e.text); const ok = await geheimPasst(env), info = `<p>Meldung von Withings: ${Number(e.status) || 0}${e.text ? ', ' + sicher(e.text) : ''}</p>`;
        return seite('Das hat nicht geklappt', (ok === false ? '<p><b>Client ID und Client Secret passen nicht zusammen.</b> Trag beide bei Cloudflare noch einmal ein.</p>' : ok ? '<p><b>Client ID und Client Secret stimmen.</b> Nur der Anmelde-Code war schon verbraucht oder abgelaufen. Geh zurück zu Vitamika, tippe noch einmal auf „Bei Withings anmelden“ und lade diese Seite nicht neu.</p>' : '<p>Geh zurück zu Vitamika und versuch die Anmeldung noch einmal.</p>') + info, 502);
      }
    }
    if (PFADE.includes(u.pathname) && r.method === 'POST') {
      if (r.headers.get('Origin') !== APP) return json({fehler: 'herkunft'}, 403);
      let d; try { d = await r.json(); } catch { return json({fehler: 'anfrage'}, 400); }
      const text = t => typeof t === 'string' && t.length > 0 && t.length <= 300, direkt = u.pathname !== '/zugang' && text(d?.zugriff);
      if (!direkt && !text(d?.token) || (u.pathname === '/ekg' && !(Number.isSafeInteger(d.id) && d.id > 0)) || (u.pathname === '/daten' && (!TAG.test(d.von) || !TAG.test(d.bis) || isNaN(Date.parse(d.von)) || isNaN(Date.parse(d.bis)) || d.von > d.bis))) return json({fehler: 'anfrage'}, 400);
      // Zwei Schritte: /zugang erneuert nur die Schlüssel. Der alte gilt bei Withings weiter, bis der neue Zugriffsschlüssel benutzt wird.
      // So hat die App den neuen Schlüssel sicher gespeichert, bevor der alte erlischt. Mit token statt zugriff geht es wie früher in einem Schritt.
      let zugriff = d.zugriff, neu = {};
      if (!direkt) try { const b = await zugang(env, {grant_type: 'refresh_token', refresh_token: d.token}); zugriff = b.access_token; neu = {token: b.refresh_token, zugriff, gilt: Number(b.expires_in) || 10800}; } catch (e) { console.log('zugang', e.status, e.text); return json({fehler: e.art === 'withings' ? 'zugang' : 'pause', nr: e.status}, 502); }
      if (u.pathname === '/zugang') return json({...neu, v: 7});
      try {
        if (u.pathname === '/daten') return json({...neu, ...(await holen(zugriff, d.von, d.bis))});
        const k = await ruf('/v2/heart', {action: 'get', signalid: d.id}, zugriff); return json({...neu, signal: k.signal, hz: k.sampling_frequency});
      } catch (e) { console.log(u.pathname, e.status, e.text); return json({...neu, fehler: e.status === 401 ? 'alt' : u.pathname === '/ekg' ? 'ekg' : 'pause', nr: Number(e.status) || 0}); }
    }
    return seite('Vitamika und Withings', '<p>Die Zwischenstation läuft. Öffne Vitamika und verbinde dort deine Uhr.</p>', u.pathname === '/' || u.pathname === '/callback' ? 200 : 404);
  }
};
