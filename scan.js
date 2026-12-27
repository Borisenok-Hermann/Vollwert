/* Vitamika. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten. Kopieren, Verändern und Weiterverbreiten nur mit schriftlicher Erlaubnis, siehe LICENSE. */
'use strict';
/* Texterkennung auf dem Gerät (Tesseract) und Auswertung von Befunden, Vitaminpackungen und Nährwerttabellen.
   lies(): Foto → Zeilen {text, bild}; befund()/packung()/naehrwerte(): Zeilen → Werte mit Bildausschnitt als Beleg. */
const SCAN = (() => {
  const nrm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[µμ]/g, 'u').replace(/[—–−]/g, '-').replace(/[|\[\]{}]/g, ' ').replace(/(\d)\s*([.,])\s*(\d)/g, '$1$2$3').replace(/\s+/g, ' ').trim();
  const zl = s => { s = String(s); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}\.\d{3}$/.test(s) && s[0] !== '0') s = s.replace('.', ''); return Number(s); };

  /* ---------- Laborbefund ---------- */
  const LABOR = [ // Reihenfolge zählt: Genaueres zuerst
    ['hba1c', /hb\s?a\s?[1il]\s?c/], ['holotc', /holo\s?-?\s?(transcobalamin|tc)/], ['b12', /vitamin\s?b\s?[1il]2|cobalamin/], ['vitd', /25\s?-?\s?\(?oh\)?[^0-9]*?(vitamin\s?-?\s?d\s?[23]?|d3?)?|vitamin\s?-?\s?d\s?[23]?|calcidiol/], ['folat', /folsaure|folat/],
    ['hcy', /homocystein/], ['ferritin', /ferritin/], ['tsat', /transferrins\S*/], ['eisen', /\beisen\b/], ['zink', /\bzink\b/], ['selen', /\bselen\b/],
    ['hkt', /hamatokrit|\bhkt?\b/], ['mcv', /\bmcv\b/], ['ery', /erythrozyten|\berys?\b/], ['leuko', /leukozyten|\bleukos?\b/], ['thrombo', /thrombozyten|\bthrombos?\b/], ['hb', /hamoglobin|\bhb\b/],
    ['ldl', /\bldl\S*( cholesterin)?/], ['hdl', /\bhdl\S*( cholesterin)?/], ['lpa', /lipoprotein\s?\(?a\)?|\blp\s?\(a\)/], ['tg', /triglyzeride|triglyceride|neutralfette?/], ['chol', /cholesterin/],
    ['ggt', /gamma\s?-?\s?gt|\bg-?gt\b|\by-?gt\b/], ['gpt', /\bgpt\b|\balat\b|\balt\b/], ['got', /\bgot\b|\basat\b|\bast\b/], ['ap', /alk\S*\s?phosph\S*|\bap\b/], ['bili', /bilirubin/],
    ['gfr', /\be?-?gfr\b/], ['krea', /kreatinin/], ['hst', /harnstoff/], ['hs', /harnsaure/], ['glu', /glu[ck]ose|blutzucker/],
    ['na', /natrium/], ['k', /kalium/], ['ca', /calcium|kalzium/], ['mg', /magnesium/], ['phos', /phosphat|phosphor/], ['tsh', /\btsh\b/], ['ft4', /\bf\s?t4\b|freies t4|thyroxin/], ['ft3', /\bf\s?t3\b|freies t3|trijodthyronin/], ['crp', /\bcrp\b|c-reaktives protein/], ['alb', /albumin/]];
  const sicher = zle => { const l = (zle.wort ?? []).filter(w => /\d/.test(w.t)); return l.length ? Math.min(...l.slice(0, 2).map(w => w.c)) : zle.wort ? 50 : 100; };
  const AUS = /urin|mikroalbumin|clearance|quotient|direkt|non-?\s?hdl|vldl|apolipo|erythrozyten-?(verteilung|breite)|\bgp\b|retikulo/;
  const EIN = s => nrm(s).replace(/[\s^]/g, '').replace('mcg', 'ug');
  function einheit(m, rest) {
    const alt = Object.values(m.alt ?? {}); if (alt.every(f => f(1) === 1)) return m.e; // nur eine Umrechnung möglich, also eindeutig
    const t = rest.replace(/ı/g, 'i').replace(/[\s^]/g, '').replace(/mcg/g, 'ug').replace(/([gl])\/d[i1|]/g, '$1/dl').replace(/([a-z]g|mol)\/[i1|](?![a-z0-9])/g, '$1/l').replace(/([a-z]g)[l1i][l1i](?![a-z0-9])/g, '$1/l').replace(/([a-z]g)[l1i]?d[l1i](?![a-z0-9])/g, '$1/dl'), c = [m.e, ...Object.keys(m.alt ?? {})].map(u => [u, EIN(u)]).sort((a, b) => b[1].length - a[1].length);
    for (const [u, n] of c) if (t.includes(n)) return u;
    for (const [u, n] of c) if (n.startsWith('ug') && /(?:^|[\d\s,.)])[pyjnhf]?[gq9]\/(d?[l1i])/.test(t) && t.includes('/' + n.split('/')[1])) return u; // µ wird oft als p, y oder h gelesen
    return null;
  }
  function befund(zeilen) {
    const w = {}, unklar = [], s = {datum: null, alle: []}, tag = d => { const [a, m, j] = d[1] ? [d[1], d[2], d[3]] : [d[6], d[5], d[4]]; if (+m < 1 || +m > 12 || +a < 1 || +a > 31) return null; return `${j.length === 2 ? '20' + j : j}-${m.padStart(2, '0')}-${a.padStart(2, '0')}`; }, DAT = /\b(\d{1,2})[./-](\d{1,2})[./-](20\d\d|\d\d)\b(?![./-]\d)|\b(20\d\d)-(\d\d)-(\d\d)\b/g, heute = (h => `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`)(new Date());
    for (const zle of zeilen) {
      const t = nrm(zle.text), kw = t.match(/abnahme|entnahme|entnommen|probeneingang|eingang/); if (kw && !s.datum) { const d = [...t.slice(kw.index).matchAll(DAT)].map(tag).find(q => q && q <= heute); if (d) s.datum = d; }
      const vom = t.match(/(?:befund|bericht|labor|auftrag)\S*.{0,12}?\bv[oc]m\s+(?=\d)/); if (vom && !s.vom) { const d = [...t.slice(vom.index).matchAll(DAT)].map(tag)[0]; if (d && d <= heute) s.vom = d; }
      if (!/geb|birth/.test(t)) for (const d of t.matchAll(DAT)) { const q = tag(d); if (q && q <= heute && q > '2005') s.alle.push(q); }
      if (AUS.test(t)) continue; const tr = LABOR.map(([id, re]) => [id, t.match(re)]).find(a => a[1]); if (!tr) continue;
      const id = tr[0], m = MARKER[id]; if (w[id]) continue;
      let r = ' ' + t.slice(tr[1].index + tr[1][0].length).replace(/10\s?[\^*]?\s?(9|12)\s?\/\s?[l1]/, (q, e) => e === '9' ? 'g/l' : 't/l').replace(/1[,.]73\s?m\S*/, ' ').replace(/\b\d\d?\.\d\d?\.(20)?\d\d\b/, ' ');
      const u = einheit(m, r); r = r.replace(/\/\s?1\b/g, '/l'); let lo = null, hi = null;
      let kommaBereich = false; const sp = r.match(/(\d+(?:[.,]\d+)?)\s*(?:-|bis)\s*(\d+(?:[.,]\d+)?)/); if (sp && zl(sp[1]) < zl(sp[2])) { lo = zl(sp[1]); hi = zl(sp[2]); kommaBereich = /[.,]\d/.test(sp[1]) && /[.,]\d/.test(sp[2]); r = r.replace(sp[0], ' '); }
      const zn = [...r.matchAll(/([<>]|\bbis\b|\bab\b|\bunter\b|\buber\b)?\s*=?\s*(\d+(?:[.,]\d+)?)/g)].map(a => [a[1], zl(a[2]), a[2]]); if (!zn.length) continue;
      let i = 0; if (zn[0][0] && zn.length > 1 && !zn[1][0]) i = 1; let v = zn[i][1], kw2 = '';
      if (lo == null) { const g = zn.find((a, j) => j !== i && a[0]); if (g) { /<|bis|unter/.test(g[0]) ? hi = g[1] : lo = g[1]; kommaBereich = /[.,]\d/.test(g[2]); } }
      // Tabellenlinien und schwache Kommas: doppelt gelesene letzte Ziffer (12,2 -> 12,22) und verlorenes Komma (39,3 -> 393)
      const stellen = q => (String(q).split(/[.,]/)[1] ?? '').length, text = zn[i][2];
      if (v >= 10 && /[.,](\d)\1$/.test(text) && kommaBereich && Math.max(stellen(lo), stellen(hi)) <= 1) { v = zl(text.slice(0, -1)); kw2 = `Gelesen wurde ${text.replace('.', ',')}, die letzte Ziffer war vermutlich doppelt. Bitte vergleichen.`; }
      else if (kommaBereich && !/[.,]/.test(text) && lo && hi && v > hi * 1.5 && v / 10 > lo * .4 && v / 10 < hi * 2) { v = v / 10; kw2 = `Gelesen wurde ${text}, das Komma fehlte vermutlich. Bitte genau vergleichen.`; }
      const kommaFehlt = !kw2 && kommaBereich && !/[.,]/.test(text) && v >= 10;
      if (!isFinite(v) || (zn.length === 1 && zn[0][0] && lo == null && hi == null && !/</.test(zn[0][0]))) continue;
      let ue = u; if (!ue && lo != null && hi != null && m.m) { const [a, b] = m.m; if ((a == null || (lo > a / 1.6 && lo < a * 1.6)) && (b == null || (hi > b / 1.6 && hi < b * 1.6))) ue = m.e; } // Bereich verrät die Einheit
      const [da, db] = m.m ?? [], f = m.alt?.[ue] ?? (q => q), nah = (q, d) => q == null || d == null || (f(q) > d / 3 && f(q) < d * 3); let kb = '';
      if (ue && (!nah(lo, da) || !nah(hi, db)) && nah(lo == null ? null : lo / 10, da) && nah(hi == null ? null : hi / 10, db) && !(hi && v > hi / 2) && !(lo && !hi && v > lo)) { lo = lo == null ? null : lo / 10; hi = hi == null ? null : hi / 10; kb = 'Im Bereich fehlte vermutlich ein Komma, bitte prüfen.'; }
      const komma = (hi && v > hi * 5) || (lo && v < lo / 5) || (ue && ((lo != null && da != null && (f(lo) > da * 5 || f(lo) < da / 5)) || (hi != null && db != null && (f(hi) > db * 5 || f(hi) < db / 5)) || (db && f(v) > db * 8) || (da && f(v) < da / 8)));
      if (!ue) lo = hi = null;
      w[id] = {w: ue ? v : null, lo, hi, u: ue, get bild() { return zle.bild; }, sicher: sicher(zle), text: zle.text.trim(), sanft: !!kb, warn: !ue ? 'Die Einheit war nicht lesbar. Bitte Zahl und Einheit selbst eintragen.' : komma ? 'Zahl oder Bereich sieht ungewöhnlich aus. Fehlt ein Komma?' : kommaFehlt ? 'Der Bereich hat ein Komma, der Wert nicht. Fehlt es?' : kw2 || kb}; if (!ue) unklar.push(m.n);
    }
    const alle = Object.values(w), schlecht = alle.filter(q => /Einheit|ungewöhnlich/.test(q.warn)).length; if (alle.length >= 5 && schlecht >= Math.max(3, alle.length * .25)) for (const q of alle) q.warn ||= 'Auf diesem Foto passt vieles nicht zusammen, vielleicht sind Zeilen verrutscht. Bitte genau vergleichen oder neu fotografieren.';
    return {datum: s.datum, vielleicht: s.vom ?? s.alle.sort().at(-1) ?? null, werte: w, unklar};
  }

  /* ---------- Vitaminpackung und Nährwerttabelle ---------- */
  const STOFF = [['b12', /vitamin\s?b\s?[1il]2|cobalamin/], ['b1', /vitamin\s?b\s?[1il](?![0-9])|thiamin/], ['b2', /vitamin\s?b\s?2|riboflavin/], ['b3', /niacin|vitamin\s?b\s?3/], ['b5', /pantothen\S*|vitamin\s?b\s?5/], ['b6', /vitamin\s?b\s?6/], ['b7', /biotin|vitamin\s?b\s?7/], ['fs', /folsaure|folat\S*|vitamin\s?b\s?9/],
    ['va', /vitamin\s?a\b/], ['vd', /vitamin\s?d\s?3?\b/], ['ve', /vitamin\s?e\b/], ['vk', /vitamin\s?k\s?[12]?\b/], ['vc', /vitamin\s?c\b/], ['k', /\bkalium\b/], ['ca', /\b(calcium|kalzium)\b/], ['mg', /\bmagnesium\b/], ['p', /\bphosphor\b/], ['fe', /\beisen\b/], ['zn', /\bzink\b/], ['jod', /\bjod\b/], ['cu', /\bkupfer\b/], ['mn', /\bmangan\b/], ['se', /\bselen\b/], ['epa', /\bepa\b|eicosapenta\S*/], ['dha', /\bdha\b|docosahexa\S*/]];
  const NAEHRW = [['kcal', /brennwert|energie\b/], ['sfa', /ges[ae]ttigt\S*(\s?fetts\S*)?/], ['fett', /\bfett\b/], ['zucker', /\bzucker\b/], ['kh', /kohlenhydrat\S*/], ['bal', /ballasts\S*/], ['ew', /eiweiss|protein\b/], ['salz', /\bsalz\b/]];
  const ZIEL = k => k === 'fs' || k === 'se' ? 'ug' : k === 'epa' || k === 'dha' ? 'g' : NAEHR[k] ? EIN(NAEHR[k].e) : 'g', GR = {g: 1, mg: 1e-3, ug: 1e-6}, IE = {vd: .025, va: .3, ve: .67};
  const NRV = {va: 800, vd: 5, ve: 12, vk: 75, vc: 80, b1: 1.1, b2: 1.4, b3: 16, b6: 1.4, fs: 200, b12: 2.5, b7: 50, b5: 6, k: 2000, ca: 800, p: 700, mg: 375, fe: 14, zn: 10, cu: 1, mn: 2, se: 55, jod: 150}; // EU-Bezugswerte der Prozentangabe
  function menge(k, rest) {
    const a = rest.replace(/\bmcg\b/g, 'ug').match(/<?\s*(\d+(?:[.,]\d+)?)\s*(mg|ug|[pyhf]g|g|i\s?\.?\s?e\.?|iu)\b/); if (!a) return null; const v = zl(a[1]); let e = a[2].replace(/[\s.]/g, '');
    if (e === 'ie' || e === 'iu') return IE[k] ? {v: v * IE[k], warn: 'Aus I.E. umgerechnet.'} : null; if (/^[pyhf]g$/.test(e)) e = 'ug';
    return {v: v * GR[e] / GR[ZIEL(k)], warn: ''};
  }
  function gramm(k, rest, kopf) { // erste Spalte (je 100 g); ein g wird oft als 9, 8 oder 6 gelesen
    const a = rest.match(/<?\s*(\d+(?:[.,]\d+)?)\s*(mg|g\b)?/); if (!a) return null; let t = a[1], warn = ''; if (a[2]) return {v: zl(t) / (a[2] === 'mg' ? 1000 : 1), warn};
    const nk = (t.split(/[.,]/)[1] ?? '').length, max = k === 'salz' ? 2 : 1; if (nk > max && /[9865q]$/.test(t)) { t = t.slice(0, -1); } else if (!/\(?\s?(in )?g\)?/.test(kopf.slice(-6)) || nk === 0) warn = 'Die Einheit g war nicht lesbar, bitte vergleichen.';
    return {v: zl(t), warn};
  }
  function stoffe(zeilen, liste, w = {}, belege = []) {
    for (const zle of zeilen) {
      const t = nrm(zle.text), fund = []; for (const [k, re] of liste) { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(t))) { if (!fund.some(f => m.index < f.bis && m.index + m[0].length > f.ab)) fund.push({k, ab: m.index, bis: m.index + m[0].length}); if (!m[0].length) break; } }
      fund.sort((a, b) => a.ab - b.ab).forEach((f, i) => { if (w[f.k] != null) return; const rest = t.slice(f.bis, fund[i + 1]?.ab ?? t.length); let q;
        if (f.k === 'kcal') { const c = rest.match(/(\d+(?:[.,]\d+)?)\s*k?\s?cal/); q = c && {v: zl(c[1]), warn: ''}; } else { if (liste === NAEHRW) q = gramm(f.k, rest, t.slice(0, f.bis + 6)); else q = menge(f.k, rest); }
        if (liste === STOFF && NRV[f.k]) { const pz = rest.match(/(\d+(?:[.,]\d+)?)\s?%/), soll = pz && zl(pz[1]) * NRV[f.k] / 100; // Prozent als Gegenprobe
          if (soll && !q) q = {v: soll, warn: 'Aus der Prozentangabe berechnet.'}; else if (soll && Math.abs(q.v / soll - 1) > .15) q = {v: q.v, warn: `Passt nicht zur Prozentangabe, die ergäbe ${String(+soll.toPrecision(3)).replace('.', ',')}.`}; }
        if (liste === NAEHRW && f.k !== 'kcal' && q && q.v > 100) q = {v: q.v / 10, warn: 'Hier fehlte vermutlich ein Komma.'};
        if (!q || !isFinite(q.v)) return; w[f.k] = +q.v.toPrecision(4); belege.push({k: f.k, v: w[f.k], get bild() { return zle.bild; }, sicher: sicher(zle), text: zle.text.trim(), sanft: /Prozentangabe berechnet|I.E./.test(q.warn), warn: q.warn}); });
    }
    return {w, belege};
  }
  const packung = zeilen => { const r = stoffe(zeilen, STOFF); if (r.w.epa != null || r.w.dha != null) { r.w.epadha = +((r.w.epa || 0) + (r.w.dha || 0)).toPrecision(4); delete r.w.epa; delete r.w.dha; } return r; };
  const naehrwerte = zeilen => {
    const r = stoffe(zeilen, NAEHRW); if (r.w.kcal == null) for (const q of zeilen) { const c = nrm(q.text).match(/(\d+(?:[.,]\d+)?)\s?kcal/); if (c) { r.w.kcal = zl(c[1]); r.belege.unshift({k: 'kcal', v: r.w.kcal, get bild() { return q.bild; }, sicher: sicher(q), text: q.text.trim(), warn: ''}); break; } }
    const {kcal, fett, sfa, kh, zucker, ew} = r.w, alles = [kcal, fett, kh, ew].every(q => q != null), soll = 9 * (fett ?? 0) + 4 * (kh ?? 0) + 4 * (ew ?? 0) + 2 * (r.w.bal ?? 0); // Gegenprobe: Energie muss zu Fett, Kohlenhydraten und Eiweiß passen
    const schief = (alles && Math.abs(soll - kcal) > 12 + kcal * .13) || (!alles && kcal != null && soll > kcal * 1.13 + 12) || sfa > fett || zucker > kh; if (schief) for (const b of r.belege) b.warn ||= 'Die Kalorien passen nicht zu Fett, Kohlenhydraten und Eiweiß. Bitte jede Zeile vergleichen.';
    const v = stoffe(zeilen, STOFF.filter(a => ['ca', 'fe', 'mg', 'vd', 'vc', 'b12', 'jod'].includes(a[0]))); Object.assign(r.w, v.w); r.belege.push(...v.belege); return r;
  };

  /* ---------- Bild ---------- */
  const bildVon = f => new Promise((ok, nein) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1e3); }; i.onerror = () => { URL.revokeObjectURL(u); nein({code: 'image_rejected'}); }; i.src = u; });
  /* Bildaufbereitung: aufrecht drehen, Wellen und Schräglage ausgleichen, Schrift auf passende Höhe bringen, Licht angleichen */
  const flaeche = (b, h, f) => { const c = document.createElement('canvas'); c.width = b; c.height = h; if (f) { const x = c.getContext('2d'); x.fillStyle = f; x.fillRect(0, 0, b, h); } return c; };
  function gleit(g, B, H, R, max) { // größter oder kleinster Wert im Quadrat (2R+1), erst waagerecht, dann senkrecht
    const lauf = (q, z, n, m, sn, sm) => { const L = 2 * R + 1, v = new Float32Array(n + 2 * R), a = new Float32Array(n + 2 * R), b = new Float32Array(n + 2 * R), N = v.length; for (let j = 0; j < m; j++) { const o = j * sm; for (let i = 0; i < N; i++) v[i] = q[o + (i < R ? 0 : i >= n + R ? n - 1 : i - R) * sn]; if (max) { for (let i = 0; i < N; i++) a[i] = i % L ? (v[i] > a[i - 1] ? v[i] : a[i - 1]) : v[i]; for (let i = N - 1; i >= 0; i--) b[i] = i === N - 1 || (i + 1) % L === 0 ? v[i] : v[i] > b[i + 1] ? v[i] : b[i + 1]; for (let i = 0; i < n; i++) { const c = b[i], d = a[i + L - 1]; z[o + i * sn] = c > d ? c : d; } } else { for (let i = 0; i < N; i++) a[i] = i % L ? (v[i] < a[i - 1] ? v[i] : a[i - 1]) : v[i]; for (let i = N - 1; i >= 0; i--) b[i] = i === N - 1 || (i + 1) % L === 0 ? v[i] : v[i] < b[i + 1] ? v[i] : b[i + 1]; for (let i = 0; i < n; i++) { const c = b[i], d = a[i + L - 1]; z[o + i * sn] = c < d ? c : d; } } } return z; };
    return lauf(lauf(g, new Float32Array(g.length), B, H, 1, B), new Float32Array(g.length), H, B, B, 1);
  }
  // Nur feine Striche: Unterschied zum Hintergrund, der durch Füllen schmaler Linien entsteht. Große dunkle Flächen (Tisch, Rand) fallen weg.
  function striche(g, B, H, R, vz) { const h = gleit(gleit(g, B, H, R, vz > 0), B, H, R, vz < 0), o = new Float32Array(g.length); for (let i = 0; i < o.length; i++) o[i] = (h[i] - g[i]) * vz / Math.max(95, vz > 0 ? h[i] : 255 - h[i]) * 100; return o; }
  const quantil = (a, q) => { const n = Math.min(20000, a.length), st = a.length / n, t = new Float32Array(n); for (let i = 0; i < n; i++) t[i] = a[Math.floor(i * st)]; t.sort(); return t[Math.min(n - 1, Math.floor(q * n))]; };
  function tinte(o) { const ruhe = quantil(o, .5), streu = quantil(o.map(v => Math.abs(v - ruhe)), .5), hoch = quantil(o, .985), kon = Math.max(ruhe + 10, hoch); return {u: Math.min(ruhe + (kon - ruhe) * .4, ruhe + 3.5 * streu + 1), kon}; }
  function schrift(o, B, H, R, f = 1) { // 0 = Papier, 1 = Tinte; wo der Untergrund unruhig ist (Tisch, Stoff), liegt die Schwelle höher
    const {u, kon} = tinte(o), hb = kon * .5, S = new Float64Array((B + 1) * (H + 1)); for (let y = 0, i = 0; y < H; y++) { let z = 0; for (let x = 0; x < B; x++, i++) { z += o[i] < 0 ? 0 : o[i] > hb ? hb : o[i]; S[(y + 1) * (B + 1) + x + 1] = S[y * (B + 1) + x + 1] + z; } }
    for (let y = 0, i = 0; y < H; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1), a = y0 * (B + 1), c = y1 * (B + 1); for (let x = 0; x < B; x++, i++) { const l = Math.max(0, x - R), q = Math.min(B, x + R + 1), m = (S[c + q] - S[a + q] - S[c + l] + S[a + l]) / ((y1 - y0) * (q - l)), us = Math.max(u, m * 2.1), t = (o[i] - us) / (Math.max(us + 8, kon) - us) / f; o[i] = t < 0 ? 0 : t > 1 ? 1 : t; } } return o;
  }
  function linienWeg(t, B, H, h) { // Tabellenlinien stören die Texterkennung; Wörter bleiben, weil sie nicht überall dünn sind
    const lang = Math.round(h * 3.2), dick = Math.max(3, Math.round(h * .3)), duenn = (i, sn, max) => { let n = 1; for (let k = 1; k <= max && t[i - k * sn] > .25; k++) n++; for (let k = 1; k <= max && t[i + k * sn] > .25; k++) n++; return n; }, weg = [];
    const suche = (n, m, sn, sm, min) => { for (let y = 1; y < m - 1; y++) { let a = -1, l = 0, d = 0; for (let x = 0; x <= n; x++) { const i = y * sm + x * sn, an = x < n && (t[i] > .3 || t[i - sm] > .45 || t[i + sm] > .45); if (an) { if (a < 0) { a = x; d = 0; } l = 0; if (duenn(i, sm, dick + 1) <= dick) d++; } else if (a >= 0 && (++l > 4 || x === n)) { const e = x - l + 1; if (e - a >= min && d > (e - a) * .82) weg.push([y, a, e, sn, sm]); a = -1; } } } };
    suche(B, H, 1, B, lang); suche(H, B, B, 1, Math.round(h * 2.2)); for (const [y, a, e, sn, sm] of weg) for (let x = a; x < e; x++) { const i = y * sm + x * sn; if (duenn(i, sm, dick + 1) <= dick) for (let k = -1; k <= 1; k++) if (t[i + k * sm] != null) t[i + k * sm] = 0; }
  }
  function punkteWeg(t, B, H, h) { // Rauschpunkte, die kleiner als ein Komma sind
    const min = Math.max(5, h * h * .008), ges = new Uint8Array(t.length), st = new Int32Array(4096); for (let i = 0; i < t.length; i++) { if (ges[i] || t[i] < .25) continue; let n = 0, k = 1, z = 0, a = 0; st[0] = i; ges[i] = 1; const l = []; while (k) { const j = st[--k]; n++; z += t[j]; if (l.length < min) l.push(j); const x = j % B; for (const q of [x ? j - 1 : -1, x < B - 1 ? j + 1 : -1, j - B, j + B]) if (q >= 0 && q < t.length && !ges[q] && t[q] >= .25) { ges[q] = 1; if (k < 4096) st[k++] = q; } } if (n < min) for (const j of l) t[j] = 0; }
    for (let i = 0; i < t.length; i++) if (t[i] < .25 && !ges[i]) t[i] *= .4;
  }
  function winkel(I, B, H, von, bis, schritt) { // Zeilen stehen gerade, wenn die Zeilensummen am stärksten schwanken
    let best = [0, -1]; const pk = []; for (let y = 0; y < H; y += 1) for (let x = 0; x < B; x += 2) { const v = I[y * B + x]; if (v > .35) pk.push(x - B / 2, y - H / 2, v); }
    if (pk.length > 240000) { const n = Math.ceil(pk.length / 240000); for (let i = 0, j = 0; i < pk.length; i += 3 * n, j += 3) { pk[j] = pk[i]; pk[j + 1] = pk[i + 1]; pk[j + 2] = pk[i + 2]; } pk.length = Math.floor(pk.length / 3 / n) * 3; }
    const N = Math.ceil(Math.hypot(B, H)) + 2, p = new Float32Array(N); for (let a = von; a <= bis + 1e-6; a += schritt) { p.fill(0); const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); for (let i = 0; i < pk.length; i += 3) p[(pk[i + 1] * c - pk[i] * s + N / 2) | 0] += pk[i + 2]; let w = 0; for (let i = 1; i < N; i++) { const d = p[i] - p[i - 1]; w += d * d; } if (w > best[1]) best = [a, w]; }
    return best;
  }
  function quelle(img) { const b = img.naturalWidth || img.width, h = img.naturalHeight || img.height, f = Math.min(1, 3400 / Math.max(b, h)), c = flaeche(Math.round(b * f), Math.round(h * f), '#fff'), x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(img, 0, 0, c.width, c.height); return {d: x.getImageData(0, 0, c.width, c.height).data, B: c.width, H: c.height, c}; }
  function geometrie(q, anders) {
    const f = Math.min(1, 1100 / Math.max(q.B, q.H)), k = flaeche(Math.round(q.B * f), Math.round(q.H * f)), x = k.getContext('2d', {willReadFrequently: true}); x.imageSmoothingQuality = 'high'; x.drawImage(q.c, 0, 0, k.width, k.height); const B = k.width, H = k.height, d = x.getImageData(0, 0, B, H).data, g = new Float32Array(B * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    const lap = new Float32Array(Math.floor(q.B * q.H / 11)); for (let i = 0, n = 0; n < lap.length; n++, i += 11) { const p = i * 4, w = q.B * 4; lap[n] = p > w && p < q.d.length - w - 8 ? Math.abs(4 * q.d[p + 1] - q.d[p - 3] - q.d[p + 5] - q.d[p + 1 - w] - q.d[p + 1 + w]) : 0; } const rausch = quantil(lap, .5) / 3; const ma = gleit(g, B, H, 8, true), mi0 = gleit(g, B, H, 8, false); let an0 = 0, su = 0; for (let i = 0; i < g.length; i += 2) { const sp = ma[i] - mi0[i]; if (sp > 45) { an0++; su += (g[i] - mi0[i]) / sp; } } const vz = an0 && su / an0 < .47 ? -1 : 1, os = striche(g, B, H, 6, vz), I = schrift(os, B, H, 18); linienWeg(I, B, H, 12); const T = new Float32Array(B * H); for (let y = 0; y < H; y++) for (let u = 0; u < B; u++) T[u * H + (H - 1 - y)] = I[y * B + u]; // T: um 90° gedreht
    let a = winkel(I, B, H, -12, 12, 1), t = winkel(T, H, B, -12, 12, 1); const quer = (t[1] > a[1] * 1.3) !== !!anders; const J = quer ? T : I, JB = quer ? H : B, JH = quer ? B : H; a = quer ? t : a; const w = winkel(J, JB, JH, a[0] - 1, a[0] + 1, .2)[0];
    // aufrechte Arbeitskarte
    const s = Math.sin(w * Math.PI / 180), c = Math.cos(w * Math.PI / 180), RB = Math.ceil(JB * c + JH * Math.abs(s)), RH = Math.ceil(JH * c + JB * Math.abs(s)), K = new Float32Array(RB * RH); for (let y = 0; y < RH; y++) for (let u = 0; u < RB; u++) { const dx = u - RB / 2, dy = y - RH / 2, sx = Math.round(dx * c - dy * s + JB / 2), sy = Math.round(dx * s + dy * c + JH / 2); if (sx >= 0 && sy >= 0 && sx < JB && sy < JH) K[y * RB + u] = J[sy * JB + sx]; }
    // Wellen und Schräglage: glatte Verschiebung suchen, bei der alle Spalten zusammen die schärfsten Zeilen ergeben
    let pk = [], sx = [], sy = []; for (let y = 0; y < RH; y++) for (let x = 0; x < RB; x++) { const v = K[y * RB + x]; if (v > .4) { pk.push(x, y); } }
    { const n = pk.length / 2, st = Math.max(1, Math.floor(n / 5000)); for (let i = 0; i < n; i += st) { sx.push(pk[i * 2]); sy.push(pk[i * 2 + 1]); } sx.sort((a, b) => a - b); sy.sort((a, b) => a - b); }
    const gq = (l, q, o) => l.length ? l[Math.floor((l.length - 1) * q)] : o, X0 = gq(sx, .004, 0), X1 = gq(sx, .996, RB), Y0 = gq(sy, .004, 0), Y1 = gq(sy, .996, RH), mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2, wx = Math.max(60, (X1 - X0) / 2), wy = Math.max(40, (Y1 - Y0) / 2);
    const st = Math.max(1, Math.ceil(pk.length / 2 / 45000)), N = Math.floor(pk.length / 2 / st), U = new Float32Array(N), V = new Float32Array(N), YY = new Float32Array(N); for (let i = 0; i < N; i++) { U[i] = (pk[i * st * 2] - mx) / wx; YY[i] = pk[i * st * 2 + 1]; V[i] = (YY[i] - my) / wy; } pk = null;
    const F = [(u, v) => u, (u, v) => u * u, (u, v) => u * v, (u, v) => u * u * u - .6 * u, (u, v) => u * u * v], T0 = F.map(f => U.map((u, i) => f(u, V[i]))), ko = new Float32Array(5), L = RH + 400, hist = new Float32Array(L), akt = new Float32Array(N);
    const guete = (j, d, br) => { hist.fill(0); const t = j == null ? null : T0[j]; for (let i = 0; i < N; i++) { const y = YY[i] - akt[i] - (t ? d * t[i] : 0) + 200; const p = y / br, q = p | 0, f = p - q; if (q >= 0 && q < L - 1) { hist[q] += 1 - f; hist[q + 1] += f; } } let z = 0; for (let i = 0; i < hist.length; i++) z += hist[i] * hist[i]; return z * br; };
    const grenze = [.06 * wx, .08 * wx, .1 * wy, .07 * wx, .05 * wy]; // mehr verbiegt sich echtes Papier kaum; sonst würden Zeilen zusammengeschoben
    const steigen = (br, schritte) => { let best = guete(null, 0, br); for (const sw of schritte) for (let r = 0, weiter = true; r < 8 && weiter; r++) { weiter = false; for (let j = 0; j < 5; j++) for (const vz of [1, -1]) { const w0 = Math.abs(ko[j] + vz * sw); if (w0 > grenze[j] && w0 > Math.abs(ko[j])) continue; const g1 = guete(j, vz * sw, br); if (g1 > best * 1.001) { best = g1; ko[j] += vz * sw; const t = T0[j]; for (let i = 0; i < N; i++) akt[i] += vz * sw * t[i]; weiter = true; } } } return best; };
    steigen(3, [4, 2]); steigen(2, [2, 1]);
    steigen(1, [1, .5]);
    const dy = (x, y) => { const u = Math.max(-1.15, Math.min(1.15, (x - mx) / wx)), v = Math.max(-1.15, Math.min(1.15, (y - my) / wy)); return ko[0] * u + ko[1] * u * u + ko[2] * u * v + ko[3] * (u * u * u - .6 * u) + ko[4] * u * u * v; };
    // Schrifthöhe aus den Zeilensummen
    const Z = new Float32Array(RH + 1); for (let i = 0; i < N; i++) { const q = Math.round(YY[i] - akt[i]); if (q >= 0 && q < RH) Z[q]++; } const hi = quantil(Z.filter(v => v), .8) || 1, lf = []; let an = 0; for (let y = 0; y < RH; y++) { if (Z[y] > hi * .22) an++; else { if (an > 3) lf.push(an); an = 0; } } lf.sort((a, b) => a - b); const hoehe = (lf[Math.floor(lf.length / 2)] ?? 14) / f;
    const rand = 26; return {rausch, quer, s, c, RB, RH, JB, JH, dy, f, hoehe, vz, k: [...ko], x0: Math.max(0, X0 - rand), y0: Math.max(0, Y0 - rand - Math.abs(ko[1])), x1: Math.min(RB, X1 + rand), y1: Math.min(RH, Y1 + rand + Math.abs(ko[1]))};
  }
  function entzerrt(q, g, ziel, kopf) { // ein Durchgang: Ausgabe ← Wellen ← Drehung ← Original
    const m = Math.max(.35, Math.min(2.6, ziel / g.hoehe)), bb = g.x1 - g.x0, hh = g.y1 - g.y0, gr = Math.min(1, 3600 / (Math.max(bb, hh) / g.f * m)), sk = m * gr, B = Math.max(8, Math.round(bb / g.f * sk)), H = Math.max(8, Math.round(hh / g.f * sk)), aus = new ImageData(B, H), o = aus.data, G = new Float32Array(B * H), d = q.d, je = g.f / sk, SB = q.B, SH = q.H, rf = 1 / g.f, zeile = new Float32Array(B); let r0 = 0, r1 = 0, r2 = 0, rn = 0; for (let x = 0; x < SB; x += 7) for (const y of [2, SH - 3]) { const p = (y * SB + x) * 4; r0 += d[p]; r1 += d[p + 1]; r2 += d[p + 2]; rn++; } r0 /= rn; r1 /= rn; r2 /= rn;
    for (let y = 0, i = 0; y < H; y++) { const yy = kopf ? H - 1 - y : y; for (let x = 0; x < B; x += 16) zeile[x] = g.dy(g.x0 + (kopf ? B - 1 - x : x) * je, g.y0 + yy * je); for (let x = 0; x < B; x++) if (x & 15) { const l = x & ~15, r = l + 16 < B ? l + 16 : l; zeile[x] = zeile[l] + (zeile[r] - zeile[l]) * (x - l) / 16; }
      for (let x = 0; x < B; x++, i++) { const xx = kopf ? B - 1 - x : x, u = g.x0 + xx * je - g.RB / 2, v = g.y0 + yy * je + zeile[x] - g.RH / 2; let sx = u * g.c - v * g.s + g.JB / 2, sy = u * g.s + v * g.c + g.JH / 2; if (g.quer) { const t = sx; sx = sy; sy = g.JB - 1 - t; } sx *= rf; sy *= rf; let R = 255, Gn = 255, Bl = 255; if (sx >= 0 && sy >= 0 && sx < SB - 1 && sy < SH - 1) { const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p = (y0 * SB + x0) * 4, w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy, p2 = p + SB * 4; R = d[p] * w00 + d[p + 4] * w10 + d[p2] * w01 + d[p2 + 4] * w11; Gn = d[p + 1] * w00 + d[p + 5] * w10 + d[p2 + 1] * w01 + d[p2 + 5] * w11; Bl = d[p + 2] * w00 + d[p + 6] * w10 + d[p2 + 2] * w01 + d[p2 + 6] * w11; } else { R = r0; Gn = r1; Bl = r2; }
        const j = i * 4; o[j] = R; o[j + 1] = Gn; o[j + 2] = Bl; o[j + 3] = 255; G[i] = R * .3 + Gn * .59 + Bl * .11; } }
    const farbe = flaeche(B, H); farbe.getContext('2d').putImageData(aus, 0, 0); return {farbe, G, B, H, h: g.hoehe * sk, vz: g.vz, laut: g.rausch * Math.min(1, 1 / sk) > 9 ? 2 : g.rausch * Math.min(1, 1 / sk) > 5 ? 1 : 0};
  }
  function druck(e, {weich, gamma}) { // Graubild für die Texterkennung
    let {G, B, H} = e; for (let n = 0; n < Math.max(weich, weich + e.laut); n++) { const o = new Float32Array(G.length); for (let y = 0; y < H; y++) for (let x = 0, i = y * B; x < B; x++, i++) { const u = y ? i - B : i, d = y < H - 1 ? i + B : i, l = x ? 1 : 0, r = x < B - 1 ? 1 : 0; o[i] = (G[u - l] + 2 * G[u] + G[u + r] + 2 * G[i - l] + 4 * G[i] + 2 * G[i + r] + G[d - l] + 2 * G[d] + G[d + r]) / 16; } G = o; }
    const o = striche(G, B, H, Math.max(5, Math.round(e.h * .6)), e.vz), c = flaeche(B, H), x = c.getContext('2d'), d = x.createImageData(B, H), p = d.data; schrift(o, B, H, Math.round(e.h * 1.8), .9); linienWeg(o, B, H, e.h); punkteWeg(o, B, H, e.h); for (let i = 0; i < o.length; i++) { const v = 255 * (1 - (gamma === 1 ? o[i] : o[i] ** gamma)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; p[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return c;
  }
  const lade = src => new Promise((ok, nein) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); nein({code: 'laden'}); }; document.head.append(s); });
  // Ausschnitt einer Zeile, Wörter eng nebeneinander, damit er auf dem Handy lesbar bleibt
  const mitBild = (z, farbe) => Object.defineProperty(z, 'bild', {get() { if (z._ == null) {
    const l = z.w.length ? z.w : [z.b], r = 5, lu = 22, H = Math.max(...l.map(q => q.y1 - q.y0)) + 2 * r, B = l.reduce((q, a) => q + a.x1 - a.x0 + 2 * r + lu, 0), m = Math.min(2, 900 / B), s = document.createElement('canvas'), x = s.getContext('2d'); s.width = B * m; s.height = H * m; x.fillStyle = '#fff'; x.fillRect(0, 0, s.width, s.height); let p = 0;
    for (const a of l) { const mitte = (a.y0 + a.y1) / 2, bb = a.x1 - a.x0 + 2 * r; x.drawImage(farbe, a.x0 - r, mitte - H / 2, bb, H, p * m, 0, bb * m, H * m); p += bb + lu; } z._ = s.toDataURL('image/jpeg', .8); } return z._; }});

  /* ---------- PDF: Text direkt lesen, eingescannte Seiten als Bild ---------- */
  const istPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name ?? '');
  async function pdfSeiten(f, max, stop = () => {}) {
    if (!window.pdfjsLib) await lade('pdf/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdf/pdf.worker.min.js', location.href).href;
    const auf = pdfjsLib.getDocument({data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, useSystemFonts: true}), erg = []; let d;
    try { d = await auf.promise; } catch (e) { throw {code: e?.name === 'PasswordException' ? 'pdf_passwort' : 'pdf_kaputt'}; }
    try { for (let i = 1; i <= Math.min(d.numPages, max); i++) { stop(); const s = await d.getPage(i), v1 = s.getViewport({scale: 1}), v = s.getViewport({scale: Math.min(3, 2000 / Math.max(v1.width, v1.height))}), c = document.createElement('canvas'); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await s.render({canvasContext: x, viewport: v}).promise;
      const teile = (await s.getTextContent()).items.filter(q => q.str?.trim()).map(q => { const [px, py] = v.convertToViewportPoint(q.transform[4], q.transform[5]), h = (q.height || Math.hypot(q.transform[2], q.transform[3])) * v.scale; return {t: q.str, x0: px, x1: px + q.width * v.scale, y0: py - h, y1: py + h * .25, m: py - h * .4, h}; }).sort((a, b) => a.m - b.m), zeilen = [];
      for (const q of teile) { const z = zeilen.find(l => Math.abs(l.m - q.m) < Math.min(l.h, q.h) * .5); if (z) z.l.push(q); else zeilen.push({m: q.m, h: q.h, l: [q]}); }
      erg.push({c, zeilen: zeilen.map(z => { z.l.sort((a, b) => a.x0 - b.x0); let t = ''; z.l.forEach((q, j) => { const v0 = z.l[j - 1]; t += (v0 && q.x0 - v0.x1 > q.h * .12 ? (q.x0 - v0.x1 > q.h ? '   ' : ' ') : '') + q.t; }); return mitBild({text: t, w: z.l, b: null}, c); })}); s.cleanup(); }
      return {seiten: erg, mehr: d.numPages > max}; } finally { d.destroy(); }
  }
  async function pdfBilder(f, max) { const {seiten} = await pdfSeiten(f, max); return Promise.all(seiten.map(s => new Promise(ok => s.c.toBlob(ok, 'image/jpeg', .9)))); }

  /* ---------- Mehrfach lesen und vergleichen ---------- */
  const AUSW = {befund, supp: packung, eigen: naehrwerte}, feldVon = r => r.werte ?? r.w, wertVon = (r, k) => r.werte ? r.werte[k]?.w : r.w[k];
  function vereinen(art, lauf) { // lauf: Ergebnisse mehrerer Lesungen desselben Bildes
    const alle = new Set(lauf.flatMap(r => Object.keys(feldVon(r)))), z = art === 'befund' ? {datum: lauf.find(r => r.datum)?.datum ?? null, vielleicht: lauf.find(r => r.vielleicht)?.vielleicht ?? null, werte: {}} : {w: {}, belege: []};
    for (const k of alle) { const st = new Map(); lauf.forEach((r, i) => { const v = wertVon(r, k); if (v == null) return; const e = st.get(v) ?? {v, n: 0, g: 0, r, i}, b = belegVon(r, k); e.n++; e.g += (b?.warn && !b.sanft ? .25 : 1) * (.4 + (b?.sicher ?? 60) / 100); if (!b?.warn && belegVon(e.r, k)?.warn) e.r = r; st.set(v, e); });
      const l = [...st.values()].sort((a, b) => b.g - a.g), best = l[0]; let warn = '';
      if (!best) { const r = lauf.find(q => feldVon(q)[k]); if (art === 'befund' && r) z.werte[k] = r.werte[k]; continue; }
      if (l.length > 1 && l[1].g > best.g * .34) warn = `Unsicher gelesen, möglich wäre auch ${String(l[1].v).replace('.', ',')}.`; else if (best.n === 1 && lauf.length > 1) warn = 'Unsicher gelesen, bitte genau vergleichen.';
      if (art === 'befund') z.werte[k] = {...best.r.werte[k], bild: best.r.werte[k].bild, warn: best.r.werte[k].warn || warn}; else { z.w[k] = best.v; for (const b of best.r.belege.filter(b => b.k === k || (k === 'epadha' && (b.k === 'epa' || b.k === 'dha')))) z.belege.push({...b, bild: b.bild, warn: b.warn || warn}); } }
    return z;
  }
  // Gegenprobe im Blutbild: MCV ist immer Hämatokrit mal 10 durch Erythrozyten
  function blutbild(w) { const {hkt, ery, mcv} = w; if (![hkt, ery, mcv].every(q => q?.w > 0) || ery.u !== 'Mio/µl' && !/pl|t\/l/i.test(ery.u ?? '')) return; const soll = hkt.w * 10 / ery.w; if (hkt.w > 1 && Math.abs(soll / mcv.w - 1) > .07) for (const q of [hkt, ery, mcv]) q.warn ||= 'Hämatokrit, Erythrozyten und MCV passen nicht zusammen. Einer der drei Werte ist vermutlich falsch gelesen.'; }
  const belegVon = (r, k) => r.werte ? r.werte[k] : r.belege.find(b => b.k === k);
  const zahl = r => Object.keys(feldVon(r)).filter(k => wertVon(r, k) != null).length;
  const gleich = (a, b) => { const k = new Set([...Object.keys(feldVon(a)), ...Object.keys(feldVon(b))]); let g = 0; for (const q of k) if (wertVon(a, q) === wertVon(b, q) && wertVon(a, q) != null) g++; return k.size ? g / k.size : 0; };
  const STUFEN = [{ziel: 30, weich: 0, gamma: 1, psm: '6'}, {ziel: 38, weich: 1, gamma: .8, psm: '6'}, {ziel: 25, weich: 1, gamma: 1.25, psm: '4'}];

  async function scanne(dateien, art, {melde, signal}) {
    const basis = new URL('ocr/', location.href).href, lese = AUSW[art], stop = () => { if (signal.aborted) throw {code: 'cancelled'}; }; let w, teil = 0, ganz = 1;
    const ab = new Promise((_, nein) => signal.addEventListener('abort', () => nein({code: 'cancelled'}))); ab.catch(() => {}); const luft = () => new Promise(q => setTimeout(q, 0));
    const teile = [], bilder = [];
    for (const f of dateien) { stop(); if (!istPdf(f)) { bilder.push(f); continue; } melde('PDF wird gelesen …'); const {seiten} = await Promise.race([pdfSeiten(f, 12, stop), ab]);
      const mitText = seiten.some(s => zahl(lese(s.zeilen)) > 0); for (const s of seiten) if (mitText || s.zeilen.length > 25) teile.push(lese(s.zeilen)); else bilder.push(s.c); }
    if (bilder.length) try {
      ganz = bilder.length * STUFEN.length; if (!window.Tesseract) await lade('ocr/tesseract.min.js');
      const start = Tesseract.createWorker('deu', 1, {workerPath: basis + 'worker.min.js', corePath: basis + 'tesseract-core-simd-lstm.wasm.js', langPath: basis, workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') melde(`Liest … ${Math.min(99, Math.round((teil + m.progress) / ganz * 100))} %`); }});
      start.then(q => { if (signal.aborted) q.terminate(); }).catch(() => {}); w = await Promise.race([start, ab]);
      const lauf = async (q, g, st, kopf) => { stop(); await luft(); const e = entzerrt(q, g, st.ziel, kopf), c = druck(e, st); await w.setParameters({tessedit_pageseg_mode: st.psm, preserve_interword_spaces: '1', user_defined_dpi: '200'}); const {data} = await Promise.race([w.recognize(c, {}, {blocks: true, text: false}), ab]);
        return lese((data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).filter(z => z.text.trim().length > 3).map(z => mitBild({text: z.text, b: z.bbox, w: z.words.map(a => a.bbox), wort: z.words.map(a => ({t: a.text, c: a.confidence}))}, e.farbe))); };
      for (const f of bilder) { melde('Bild wird vorbereitet …'); await luft(); const q = quelle(f instanceof HTMLCanvasElement ? f : await bildVon(f)), g0 = geometrie(q); let g = g0, g2 = null, kopf = false, r = await lauf(q, g, STUFEN[0], false);
        for (const [andere, k] of [[true, false], [false, true], [true, true]]) { if (zahl(r) >= 2) break; const gg = andere ? g2 ??= geometrie(q, true) : g0, u = await lauf(q, gg, STUFEN[0], k); if (zahl(u) > zahl(r)) { r = u; kopf = k; g = gg; } } // Lage unklar: alle vier Richtungen versuchen
        const l = [r]; teil++; const t1 = Date.now(); l.push(await lauf(q, g, STUFEN[1], kopf)); teil++; if ((gleich(l[0], l[1]) < 1 || zahl(r) < 3) && Date.now() - t1 < 2e4) l.push(await lauf(q, g, STUFEN[2], kopf)); teil++; teile.push(vereinen(art, l)); }
    } finally { w?.terminate(); }
    if (art === 'befund') { const o = {datum: teile.find(t => t.datum)?.datum ?? null, vielleicht: teile.map(t => t.vielleicht).filter(Boolean).sort().at(-1) ?? null, werte: {}}; for (const t of teile) for (const k in t.werte) if (o.werte[k]?.w == null) o.werte[k] = t.werte[k]; blutbild(o.werte); return o; }
    const o = {w: {}, belege: []}; for (const t of teile) for (const k in t.w) if (o.w[k] == null) { o.w[k] = t.w[k]; o.belege.push(...t.belege.filter(b => b.k === k || (k === 'epadha' && (b.k === 'epa' || b.k === 'dha')))); } return o;
  }
  return {scanne, istPdf, pdfBilder, befund, packung, naehrwerte};
})();
