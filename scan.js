/* Vollwert. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten. Kopieren, Verändern und Weiterverbreiten nur mit schriftlicher Erlaubnis, siehe LICENSE. */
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
    const w = {}, unklar = [], s = {datum: null};
    for (const zle of zeilen) {
      const t = nrm(zle.text), d = /abnahme|entnahme|entnommen|probeneingang|eingang/.test(t) && t.match(/(\d{1,2})\.(\d{1,2})\.(20\d\d|\d\d)\b/); if (d && !s.datum) s.datum = `${d[3].length === 2 ? '20' + d[3] : d[3]}-${d[2].padStart(2, '0')}-${d[1].padStart(2, '0')}`;
      if (AUS.test(t)) continue; const tr = LABOR.map(([id, re]) => [id, t.match(re)]).find(a => a[1]); if (!tr) continue;
      const id = tr[0], m = MARKER[id]; if (w[id]) continue;
      let r = ' ' + t.slice(tr[1].index + tr[1][0].length).replace(/10\s?[\^*]?\s?(9|12)\s?\/\s?[l1]/, (q, e) => e === '9' ? 'g/l' : 't/l').replace(/1[,.]73\s?m\S*/, ' ').replace(/\b\d\d?\.\d\d?\.(20)?\d\d\b/, ' ');
      const u = einheit(m, r); r = r.replace(/\/\s?1\b/g, '/l'); let lo = null, hi = null;
      const sp = r.match(/(\d+(?:[.,]\d+)?)\s*(?:-|bis)\s*(\d+(?:[.,]\d+)?)/); if (sp && zl(sp[1]) < zl(sp[2])) { lo = zl(sp[1]); hi = zl(sp[2]); r = r.replace(sp[0], ' '); }
      const zn = [...r.matchAll(/([<>]|\bbis\b|\bab\b|\bunter\b|\buber\b)?\s*=?\s*(\d+(?:[.,]\d+)?)/g)].map(a => [a[1], zl(a[2])]); if (!zn.length) continue;
      let i = 0; if (zn[0][0] && zn.length > 1 && !zn[1][0]) i = 1; const v = zn[i][1];
      if (lo == null) { const g = zn.find((a, j) => j !== i && a[0]); if (g) /<|bis|unter/.test(g[0]) ? hi = g[1] : lo = g[1]; }
      if (!isFinite(v) || (zn.length === 1 && zn[0][0] && lo == null && hi == null && !/</.test(zn[0][0]))) continue;
      let ue = u; if (!ue && lo != null && hi != null && m.m) { const [a, b] = m.m; if ((a == null || (lo > a / 1.6 && lo < a * 1.6)) && (b == null || (hi > b / 1.6 && hi < b * 1.6))) ue = m.e; } // Bereich verrät die Einheit
      const [da, db] = m.m ?? [], f = m.alt?.[ue] ?? (q => q), nah = (q, d) => q == null || d == null || (f(q) > d / 3 && f(q) < d * 3); let kb = '';
      if (ue && (!nah(lo, da) || !nah(hi, db)) && nah(lo == null ? null : lo / 10, da) && nah(hi == null ? null : hi / 10, db) && !(hi && v > hi / 2) && !(lo && !hi && v > lo)) { lo = lo == null ? null : lo / 10; hi = hi == null ? null : hi / 10; kb = 'Im Bereich fehlte vermutlich ein Komma, bitte prüfen.'; }
      const komma = (hi && v > hi * 5) || (lo && v < lo / 5) || (ue && ((lo != null && da != null && (f(lo) > da * 5 || f(lo) < da / 5)) || (hi != null && db != null && (f(hi) > db * 5 || f(hi) < db / 5)) || (db && f(v) > db * 8) || (da && f(v) < da / 8)));
      if (!ue) lo = hi = null;
      w[id] = {w: ue ? v : null, lo, hi, u: ue, bild: zle.bild, text: zle.text.trim(), warn: !ue ? 'Die Einheit war nicht lesbar. Bitte Zahl und Einheit selbst eintragen.' : komma ? 'Zahl oder Bereich sieht ungewöhnlich aus. Fehlt ein Komma?' : kb}; if (!ue) unklar.push(m.n);
    }
    return {datum: s.datum, werte: w, unklar};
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
  function stoffe(zeilen, liste, w = {}, belege = []) {
    for (const zle of zeilen) {
      const t = nrm(zle.text), fund = []; for (const [k, re] of liste) { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(t))) { if (!fund.some(f => m.index < f.bis && m.index + m[0].length > f.ab)) fund.push({k, ab: m.index, bis: m.index + m[0].length}); if (!m[0].length) break; } }
      fund.sort((a, b) => a.ab - b.ab).forEach((f, i) => { if (w[f.k] != null) return; const rest = t.slice(f.bis, fund[i + 1]?.ab ?? t.length); let q;
        if (f.k === 'kcal') { const c = rest.match(/(\d+(?:[.,]\d+)?)\s*k?\s?cal/); q = c && {v: zl(c[1]), warn: ''}; } else { q = menge(f.k, rest); if (!q && liste === NAEHRW) { const c = rest.match(/(\d+[.,]\d)9\b/); if (c) q = {v: zl(c[1]), warn: 'Das g wurde vielleicht als 9 gelesen.'}; } }
        if (liste === STOFF && NRV[f.k]) { const pz = rest.match(/(\d+(?:[.,]\d+)?)\s?%/), soll = pz && zl(pz[1]) * NRV[f.k] / 100; // Prozent als Gegenprobe
          if (soll && !q) q = {v: soll, warn: 'Aus der Prozentangabe berechnet.'}; else if (soll && Math.abs(q.v / soll - 1) > .15) q = {v: q.v, warn: `Passt nicht zur Prozentangabe, die ergäbe ${String(+soll.toPrecision(3)).replace('.', ',')}.`}; }
        if (liste === NAEHRW && f.k !== 'kcal' && q && q.v > 100) q = {v: q.v / 10, warn: 'Hier fehlte vermutlich ein Komma.'};
        if (!q || !isFinite(q.v)) return; w[f.k] = +q.v.toPrecision(4); belege.push({k: f.k, v: w[f.k], bild: zle.bild, text: zle.text.trim(), warn: q.warn}); });
    }
    return {w, belege};
  }
  const packung = zeilen => { const r = stoffe(zeilen, STOFF); if (r.w.epa != null || r.w.dha != null) { r.w.epadha = +((r.w.epa || 0) + (r.w.dha || 0)).toPrecision(4); delete r.w.epa; delete r.w.dha; } return r; };
  const naehrwerte = zeilen => {
    const r = stoffe(zeilen, NAEHRW); if (r.w.kcal == null) for (const q of zeilen) { const c = nrm(q.text).match(/(\d+(?:[.,]\d+)?)\s?kcal/); if (c) { r.w.kcal = zl(c[1]); r.belege.unshift({k: 'kcal', v: r.w.kcal, bild: q.bild, text: q.text.trim(), warn: ''}); break; } }
    const v = stoffe(zeilen, STOFF.filter(a => ['ca', 'fe', 'mg', 'vd', 'vc', 'b12', 'jod'].includes(a[0]))); Object.assign(r.w, v.w); r.belege.push(...v.belege); return r;
  };

  /* ---------- Bild ---------- */
  const bildVon = f => new Promise((ok, nein) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1e3); }; i.onerror = () => { URL.revokeObjectURL(u); nein({code: 'image_rejected'}); }; i.src = u; });
  function vorbereiten(img) { // Graustufen, Schatten ausgleichen; img = Bild oder Canvas
    const b = img.naturalWidth || img.width, h = img.naturalHeight || img.height, f = Math.max(b, h) > 2400 ? 2400 / Math.max(b, h) : Math.max(b, h) < 1500 ? 1500 / Math.max(b, h) : 1, c = document.createElement('canvas'); const B = c.width = Math.round(b * f), H = c.height = Math.round(h * f);
    const x = c.getContext('2d', {willReadFrequently: true}); x.fillStyle = '#fff'; x.fillRect(0, 0, B, H); x.drawImage(img, 0, 0, B, H); const farbe = document.createElement('canvas'); farbe.width = B; farbe.height = H; farbe.getContext('2d').drawImage(c, 0, 0);
    const d = x.getImageData(0, 0, B, H), p = d.data, S = new Float64Array((B + 1) * (H + 1)), g = new Uint8Array(B * H), R = Math.round(Math.max(B, H) / 40);
    for (let y = 0, i = 0; y < H; y++) { let z = 0; for (let q = 0; q < B; q++, i++) { const v = g[i] = (p[i * 4] * 77 + p[i * 4 + 1] * 150 + p[i * 4 + 2] * 29) >> 8; z += v; S[(y + 1) * (B + 1) + q + 1] = S[y * (B + 1) + q + 1] + z; } }
    for (let y = 0, i = 0; y < H; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1); for (let q = 0; q < B; q++, i++) { const x0 = Math.max(0, q - R), x1 = Math.min(B, q + R + 1), m = (S[y1 * (B + 1) + x1] - S[y0 * (B + 1) + x1] - S[y1 * (B + 1) + x0] + S[y0 * (B + 1) + x0]) / ((y1 - y0) * (x1 - x0)), v = Math.max(0, Math.min(255, 255 + (g[i] - m * .97) * 1.7)); p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = v; } }
    x.putImageData(d, 0, 0); return {c, farbe};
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

  async function lies(dateien, {melde, signal, gut}) {
    const basis = new URL('ocr/', location.href).href, stop = () => { if (signal.aborted) throw {code: 'cancelled'}; }; let w, teil = 0, anzahl = 1;
    const ab = new Promise((_, nein) => signal.addEventListener('abort', () => nein({code: 'cancelled'}))); ab.catch(() => {});
    const erg = [], bilder = [];
    for (const f of dateien) { stop(); if (!istPdf(f)) { bilder.push(f); continue; } melde('PDF wird gelesen …'); const {seiten} = await Promise.race([pdfSeiten(f, 12, stop), ab]);
      const mitText = seiten.some(s => gut(s.zeilen) > 0); for (const s of seiten) if (mitText || s.zeilen.length > 25) erg.push(...s.zeilen); else bilder.push(s.c); }
    anzahl = bilder.length; if (!anzahl) return erg;
    try {
      if (!window.Tesseract) await lade('ocr/tesseract.min.js');
      const start = Tesseract.createWorker('deu', 1, {workerPath: basis + 'worker.min.js', corePath: basis + 'tesseract-core-simd-lstm.wasm.js', langPath: basis, workerBlobURL: false, cacheMethod: 'none', logger: m => { if (m.status === 'recognizing text') melde(`Liest … ${Math.round((teil + m.progress) / anzahl * 100)} %`); }});
      start.then(q => { if (signal.aborted) q.terminate(); }).catch(() => {}); w = await Promise.race([start, ab]);
      for (const f of bilder) { const {c, farbe} = vorbereiten(f instanceof HTMLCanvasElement ? f : await bildVon(f)); let best = [];
        for (const psm of ['6', '4']) { stop(); await w.setParameters({tessedit_pageseg_mode: psm, preserve_interword_spaces: '1'}); const {data} = await Promise.race([w.recognize(c, {}, {blocks: true, text: false}), ab]);
          const l = (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(z => ({text: z.text, b: z.bbox, w: (z.words ?? []).map(q => q.bbox)})); if (!best.length || gut(l) > gut(best)) best = l; if (gut(best) >= 3) break; }
        for (const z of best) if (z.text.trim().length > 3) erg.push(mitBild(z, farbe)); teil++; }
    } finally { w?.terminate(); }
    return erg;
  }
  return {lies, istPdf, pdfBilder, befund, packung, naehrwerte};
})();
