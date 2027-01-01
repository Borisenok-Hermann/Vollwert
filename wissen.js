/* Vitamika. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten. Kopieren, Verändern und Weiterverbreiten nur mit schriftlicher Erlaubnis, siehe LICENSE. */
'use strict';
/* Fachwissen der App: Nährstoffe, Blutwerte, Schnellauswahl. Quellen stehen in QUELLEN. */

// Auswahl nach Profil: m = Mann, w = Frau; schwanger 1–3 = Trimester; still = stillend
const nachProfil = (m, w, t1, t2, t3, st) => p =>
  p.still ? st ?? w : p.schwanger ? [t1, t2, t3][p.schwanger - 1] ?? w : p.sex === 'w' ? w : m;

// grp: f = fettlöslich, w = wasserlöslich, m = Mineralstoff, s = Sonstiges
const NAEHR = {
  va: {n: 'Vitamin A', k: 'A', e: 'µg', grp: 'f', ref: nachProfil(850, 700, 800, 800, 800, 1300), ul: {feld: 'ret', max: 3000, txt: 'Retinol aus Tierischem und Präparaten'},
    w: 'Sehen im Dunkeln, Haut, Schleimhäute, Abwehr.', t: 'Karotten, Spinat und Grünkohl liefern die Vorstufe Beta-Carotin. Etwas Fett dazu verbessert die Aufnahme. In der Schwangerschaft keine Leber und kein Retinol-Präparat ohne ärztlichen Rat.'},
  vd: {n: 'Vitamin D', k: 'D', e: 'µg', grp: 'f', ref: () => 20, ul: {feld: 'vd', max: 100, txt: 'aus allen Quellen'}, blut: ['vitd', 'ca'],
    w: 'Knochen, Muskeln, Abwehr.', t: 'Der größte Teil entsteht mit Sonne in der Haut, Essen deckt nur 10 bis 20 %. Der Richtwert von 20 µg gilt für Menschen ohne Sonnenlicht. Ob du ein Präparat brauchst, zeigt der Blutwert 25-OH-Vitamin-D.'},
  ve: {n: 'Vitamin E', k: 'E', e: 'mg', grp: 'f', ref: nachProfil(8, 8, 8, 8, 8, 13), ul: {feld: 've', max: 300, txt: 'aus allen Quellen'},
    w: 'Schützt Zellen vor Oxidation.', t: 'Pflanzenöle, Nüsse und Samen sind die besten Quellen. Ein Esslöffel Rapsöl am Tag hilft schon viel.'},
  vk: {n: 'Vitamin K', k: 'K', e: 'µg', grp: 'f', ref: p => p.sex === 'w' ? (p.alter > 50 ? 65 : 60) : (p.alter > 50 ? 80 : 70),
    w: 'Blutgerinnung und Knochen.', t: 'Grünes Blattgemüse und Kohl. Wer Marcumar oder ein ähnliches Mittel nimmt, sollte Vitamin K gleichmäßig essen und Änderungen mit der Praxis absprechen.'},
  b1: {n: 'Vitamin B1', k: 'B1', e: 'mg', grp: 'w', ref: nachProfil(1.2, 1, 1, 1.2, 1.3, 1.3), w: 'Energiegewinnung aus Kohlenhydraten, Nerven.', t: 'Vollkorn, Hülsenfrüchte, Schweinefleisch und Haferflocken. Viel Kochwasser schwemmt es aus.'},
  b2: {n: 'Vitamin B2', k: 'B2', e: 'mg', grp: 'w', ref: nachProfil(1.4, 1.1, 1.1, 1.3, 1.4, 1.4), w: 'Energiestoffwechsel, Haut, Augen.', t: 'Milchprodukte, Eier, Pilze und Mandeln.'},
  b3: {n: 'Niacin (B3)', k: 'B3', e: 'mg', grp: 'w', ref: nachProfil(15, 12, 12, 14, 16, 16), w: 'Energiestoffwechsel, Haut, Nerven.', t: 'Fleisch, Fisch, Erdnüsse und Pilze. Der Körper stellt einen Teil aus Eiweiß selbst her; das ist hier mitgerechnet.'},
  b5: {n: 'Pantothensäure (B5)', k: 'B5', e: 'mg', grp: 'w', ref: nachProfil(5, 5, 5, 5, 5, 7), w: 'Auf- und Abbau von Fett, Kohlenhydraten und Eiweiß.', t: 'Steckt in fast allem: Eier, Pilze, Vollkorn, Hülsenfrüchte.'},
  b6: {n: 'Vitamin B6', k: 'B6', e: 'mg', grp: 'w', ref: nachProfil(1.6, 1.4, 1.5, 1.8, 1.8, 1.6), ul: {feld: 'b6', max: 12, txt: 'aus allen Quellen'}, blut: ['hcy'], w: 'Eiweißstoffwechsel, Nerven, Blutbildung.', t: 'Kartoffeln, Bananen, Fisch, Geflügel, Walnüsse. Hoch dosierte Präparate können auf Dauer Nerven schädigen.'},
  b7: {n: 'Biotin (B7)', k: 'B7', e: 'µg', grp: 'w', ref: nachProfil(40, 40, 40, 40, 40, 45), w: 'Haut, Haare, Stoffwechsel.', t: 'Eier, Haferflocken, Nüsse, Pilze. Hoch dosiertes Biotin verfälscht manche Laborwerte, zum Beispiel TSH und Troponin.'},
  b9: {n: 'Folat (B9)', k: 'B9', e: 'µg', grp: 'w', ref: nachProfil(300, 300, 550, 550, 550, 450), ul: {feld: 'fs', max: 1000, txt: 'nur zugesetzte Folsäure'}, blut: ['folat', 'hcy'], w: 'Zellteilung und Blutbildung.', t: 'Blattgemüse, Hülsenfrüchte, Kohl, Orangen; möglichst roh oder kurz gegart. Bei Kinderwunsch wird zusätzlich Folsäure empfohlen (400 µg am Tag).'},
  b12: {n: 'Vitamin B12', k: 'B12', e: 'µg', grp: 'w', ref: nachProfil(4, 4, 4.5, 4.5, 4.5, 5.5), blut: ['b12', 'holotc', 'hcy'], w: 'Blutbildung und Nerven.', t: 'Kommt praktisch nur in Tierischem vor: Fisch, Fleisch, Milch, Eier. Wer vegan isst, braucht ein Präparat. Auch Metformin und Magensäureblocker können den Spiegel senken.'},
  vc: {n: 'Vitamin C', k: 'C', e: 'mg', grp: 'w', ref: p => p.still ? 125 : p.schwanger > 1 ? 105 : p.raucht ? (p.sex === 'w' ? 135 : 155) : p.sex === 'w' ? 95 : 110, blut: ['ferritin'], w: 'Abwehr, Bindegewebe, Eisenaufnahme.', t: 'Paprika, Kiwi, Brokkoli, Zitrusfrüchte. Zusammen mit pflanzlichem Eisen gegessen, steigt dessen Aufnahme.'},
  k: {n: 'Kalium', k: 'Kal', e: 'mg', grp: 'm', ref: nachProfil(4000, 4000, 4000, 4000, 4000, 4400), blut: ['k'], w: 'Herzrhythmus, Muskeln, Blutdruck.', t: 'Kartoffeln, Hülsenfrüchte, Bananen, Tomaten, Spinat. Bei Nierenkrankheit oder bestimmten Blutdruckmitteln kann zu viel gefährlich werden.'},
  ca: {n: 'Calcium', k: 'Cal', e: 'mg', grp: 'm', ref: () => 1000, ul: {feld: 'ca', max: 2500, txt: 'aus allen Quellen'}, blut: ['ca', 'vitd'], w: 'Knochen, Zähne, Muskeln.', t: 'Milchprodukte, Grünkohl, Brokkoli, Sesam und calciumreiches Mineralwasser (über 150 mg je Liter).'},
  mg: {n: 'Magnesium', k: 'Mag', e: 'mg', grp: 'm', ref: nachProfil(350, 300, 300, 300, 300, 300), ul: {feld: 'S:mg', max: 250, txt: 'nur aus Präparaten'}, blut: ['mg'], w: 'Muskeln, Nerven, Energiestoffwechsel.', t: 'Kürbiskerne, Vollkorn, Hülsenfrüchte, Nüsse. Aus Präparaten höchstens 250 mg am Tag, mehr führt oft zu Durchfall.'},
  p: {n: 'Phosphor', k: 'Pho', e: 'mg', grp: 'm', ref: () => 550, blut: ['phos'], w: 'Knochen und Energie der Zellen.', t: 'Mangel ist selten. Bei Nierenkrankheit muss Phosphor oft begrenzt werden.'},
  fe: {n: 'Eisen', k: 'Eis', e: 'mg', grp: 'm', ref: p => p.schwanger ? 27 : p.still ? 16 : p.sex !== 'w' ? 11 : p.mens === 'ja' ? 16 : p.mens === 'vorbei' ? 14 : 11, ul: {feld: 'fe', max: 40, txt: 'sichere Menge aus allen Quellen'}, blut: ['ferritin', 'hb', 'tsat'], w: 'Sauerstofftransport im Blut.', t: 'Fleisch, Linsen, Haferflocken, Kürbiskerne. Kaffee und Tee direkt zum Essen bremsen die Aufnahme. Eisenpräparate nur nach einem Blutwert.'},
  zn: {n: 'Zink', k: 'Zin', e: 'mg', grp: 'm', ref: nachProfil(14, 8, 9, 11, 11, 13), ul: {feld: 'zn', max: 25, txt: 'aus allen Quellen'}, blut: ['zink'], w: 'Abwehr, Haut, Wundheilung.', t: 'Rindfleisch, Käse, Haferflocken, Kürbiskerne, Linsen. Sauerteig und Einweichen verbessern die Aufnahme.'},
  jod: {n: 'Jod', k: 'Jod', e: 'µg', grp: 'm', ref: nachProfil(150, 150, 220, 220, 220, 230), ul: {feld: 'jod', max: 600, txt: 'aus allen Quellen'}, blut: ['tsh'], w: 'Schilddrüsenhormone.', t: 'Jodsalz, Seefisch, Milch, Eier. Trag Jodsalz zum Kochen mit ein. Bei einer Schilddrüsenkrankheit ärztlich klären. Getrocknete Algen können extrem viel Jod enthalten.'},
  cu: {n: 'Kupfer', k: 'Kup', e: 'mg', grp: 'm', ref: () => 1.25, ul: {feld: 'cu', max: 5, txt: 'aus allen Quellen'}, w: 'Eisenstoffwechsel und Bindegewebe.', t: 'Nüsse, Kakao, Vollkorn, Hülsenfrüchte. Richtwert ist die Mitte der Spanne von 1,0 bis 1,5 mg.'},
  mn: {n: 'Mangan', k: 'Man', e: 'mg', grp: 'm', ref: () => 3.5, ul: {feld: 'mn', max: 8, txt: 'sichere Menge aus allen Quellen'}, w: 'Knorpel, Knochen, Zellschutz.', t: 'Haferflocken, Vollkorn, Nüsse, Tee. Richtwert ist die Mitte der Spanne von 2 bis 5 mg.'},
  bal: {n: 'Ballaststoffe', k: 'Bal', e: 'g', grp: 's', ref: () => 30, blut: ['ldl', 'hba1c'], w: 'Darm, Sättigung, Blutzucker, Cholesterin.', t: 'Vollkorn, Hülsenfrüchte, Gemüse, Leinsamen. Langsam steigern und genug trinken.'},
  epadha: {n: 'Omega-3 (EPA und DHA)', k: 'Ω3', e: 'g', grp: 's', ref: () => .25, blut: ['tg'], w: 'Herz, Gehirn, Augen.', t: 'Lachs, Hering, Makrele; ein bis zwei Fischmahlzeiten pro Woche reichen. Ohne Fisch gibt es Algenöl. Leinöl und Walnüsse liefern die Vorstufe ALA.'}
};
const RAD = Object.keys(NAEHR);
const GRUPPEN = [['f', 'Fettlösliche Vitamine'], ['w', 'Wasserlösliche Vitamine'], ['m', 'Mineralstoffe'], ['s', 'Ballaststoffe und Omega-3']];

/* Tagesbedarf anderer Länder: [Mann, Frau, schwanger, stillend]; Eisen: [Mann, Frau mit Blutung, Frau ohne, schwanger, stillend].
   mj = Menge je Megajoule Energie. Fehlt ein Wert, gilt der deutsche. nur = nur im Vergleich, weil nicht alle Werte vorliegen. */
const MJ = v => ({mj: v});
const LAND = {
  de: {n: 'Deutschland und Österreich', q: 'DGE und ÖGE'},
  fr: {n: 'Frankreich', q: 'ANSES 2021', url: 'https://www.anses.fr/en/article/dietary-reference-values-vitamins-and-minerals', w: {va: [750, 650, 700, 1300], vd: [15, 15, 15, 15], ve: [10, 9, 9, 9], vk: [79, 79, 79, 79], b1: [MJ(.1), MJ(.1), MJ(.1), MJ(.1)], b2: [1.6, 1.6, 1.9, 2], b3: [MJ(1.6), MJ(1.6), MJ(1.6), MJ(1.6)], b5: [6, 5, 5, 7], b6: [1.7, 1.6, 1.8, 1.7], b7: [40, 40, 40, 45], b9: [330, 330, 600, 500], b12: [4, 4, 4.5, 5], vc: [110, 110, 120, 170], k: [3500, 3500, 3500, 4000], ca: [950, 950, 950, 950], mg: [380, 300, 300, 300], p: [550, 550, 550, 550], fe: [11, 16, 11, 16, 16], zn: [11.7, 9.3, 10.9, 12.2], jod: [150, 150, 200, 200], cu: [1.9, 1.5, 1.7, 1.7]}},
  uk: {n: 'Großbritannien', q: 'Public Health England 2016', url: 'https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/618167/government_dietary_recommendations.pdf', w: {va: [700, 600], vd: [10, 10, 10, 10], b1: [1, .8], b2: [1.3, 1.1], b3: [16.5, 13.2], b6: [1.4, 1.2], b9: [200, 200], b12: [1.5, 1.5], vc: [40, 40], k: [3500, 3500], ca: [700, 700], mg: [300, 270], p: [550, 550], fe: [8.7, 14.8, 8.7], zn: [9.5, 7], jod: [140, 140], cu: [1.2, 1.2], bal: [30, 30]}},
  nord: {n: 'Skandinavien und Baltikum', q: 'Nordic Nutrition Recommendations 2023', url: 'https://pub.norden.org/nord2023-003/', w: {va: [800, 700], vd: [10, 10], ve: [11, 10], vk: [75, 65], b1: [1.1, .9], b2: [1.6, 1.6], b3: [18, 14], b5: [5, 5], b6: [1.8, 1.6], b7: [40, 40], b9: [330, 330], b12: [4, 4], vc: [110, 95], k: [3500, 3500], ca: [950, 950], mg: [350, 300], p: [520, 520], fe: [9, 15, 8], zn: [12.7, 9.7], jod: [150, 150], cu: [.9, .9], mn: [3, 3]}},
  us: {n: 'USA und Kanada', q: 'National Academies', url: 'https://www.nationalacademies.org/cdn/materials/9fb9fae8-82dc-4e60-8521-30dd740d1b5e', w: {va: [900, 700, 770, 1300], vd: [15, 15, 15, 15], ve: [15, 15, 15, 19], vk: [120, 90, 90, 90], b1: [1.2, 1.1, 1.4, 1.4], b2: [1.3, 1.1, 1.4, 1.6], b3: [16, 14, 18, 17], b5: [5, 5, 6, 7], b6: [1.3, 1.3, 1.9, 2], b7: [30, 30, 30, 35], b9: [400, 400, 600, 500], b12: [2.4, 2.4, 2.6, 2.8], vc: [90, 75, 85, 120], k: [3400, 2600, 2900, 2800], ca: [1000, 1000, 1000, 1000], mg: [420, 320, 360, 310], p: [700, 700, 700, 700], fe: [8, 18, 8, 27, 9], zn: [11, 8, 11, 12], jod: [150, 150, 220, 290], cu: [.9, .9, 1, 1.3], mn: [2.3, 1.8, 2, 2.6]},
    alt: (k, p) => p.schwanger || p.still ? null : k === 'vd' && p.alter > 70 ? 20 : k === 'b6' && p.alter > 50 ? (p.sex === 'w' ? 1.5 : 1.7) : k === 'ca' && (p.alter > 70 || (p.sex === 'w' && p.alter > 50)) ? 1200 : null},
  au: {n: 'Australien und Neuseeland', q: 'NHMRC', url: 'https://www.nhmrc.gov.au/sites/default/files/images/Nutrient-reference-aus-nz-executive-summary.pdf', w: {va: [900, 700, 800, 1100], vd: [5, 5, 5, 5], ve: [10, 7, 7, 11], vk: [70, 60, 60, 60], b1: [1.2, 1.1, 1.4, 1.4], b2: [1.3, 1.1, 1.4, 1.6], b3: [16, 14, 18, 17], b5: [6, 4, 5, 6], b6: [1.3, 1.3, 1.9, 2], b7: [30, 25, 30, 35], b9: [400, 400, 600, 500], b12: [2.4, 2.4, 2.6, 2.8], vc: [45, 45, 60, 85], k: [3800, 2800, 2800, 3200], ca: [1000, 1000, 1000, 1000], mg: [420, 320, 360, 320], p: [1000, 1000, 1000, 1000], fe: [8, 18, 8, 27, 9], zn: [14, 8, 11, 12], jod: [150, 150, 220, 270], cu: [1.7, 1.2, 1.3, 1.5], mn: [5.5, 5, 5, 5], bal: [30, 25, 28, 30], epadha: [.16, .09, .115, .145]}},
  jp: {n: 'Japan', q: 'Gesundheitsministerium, Ausgabe 2020', url: 'https://www.mhlw.go.jp/content/001151422.pdf', w: {va: [900, 700, 780, 1150], vd: [8.5, 8.5, 8.5, 8.5], ve: [6, 5.5, 6.5, 7], vk: [150, 150, 150, 150], b1: [1.4, 1.1, 1.3, 1.3], b2: [1.6, 1.2, 1.5, 1.8], b3: [15, 12, 12, 15], b5: [5, 5, 5, 6], b6: [1.4, 1.1, 1.3, 1.4], b7: [50, 50, 50, 50], b9: [240, 240, 480, 340], b12: [2.4, 2.4, 2.8, 3.2], vc: [100, 100, 110, 145], k: [2500, 2000, 2000, 2200], ca: [750, 650, 650, 650], mg: [370, 290, 330, 290], p: [1000, 800, 800, 800], fe: [7.5, 10.5, 6.5, 16, 9], zn: [11, 8, 10, 12], jod: [130, 130, 240, 270], cu: [.9, .7, .8, 1.3], mn: [4, 3.5, 3.5, 3.5], bal: [21, 18, 18, 18]}},
  ind: {n: 'Indien', q: 'ICMR-NIN 2020', url: 'https://www.nin.res.in/rdabook/brief_note.pdf', w: {va: [1000, 840, 900, 950], vd: [15, 15, 15, 15], b1: [1.4, 1.4, 2, 2.1], b2: [2, 1.9, 2.7, 3], b3: [14, 11, 13, 16], b6: [1.9, 1.9, 2.3, 2.16], b9: [300, 220, 570, 330], b12: [2.2, 2.2, 2.45, 3.2], vc: [80, 65, 80, 115], k: [3500, 3500], ca: [1000, 1000, 1000, 1200], mg: [440, 370, 440, 400], p: [1000, 1000], fe: [19, 29, 19, 27, 23], zn: [17, 13.2, 14.5, 14.1], jod: [140, 140, 220, 280], bal: [30, 25]}},
  eu: {n: 'Europäische Union', q: 'EFSA 2017', nur: true, url: 'https://www.efsa.europa.eu/sites/default/files/2017_09_DRVs_summary_report.pdf', w: {b3: [MJ(1.6), MJ(1.6), MJ(1.6), MJ(1.6)], b7: [40, 40, 40, 45], b9: [330, 330, 600, 500], b12: [4, 4, 4.5, 5], k: [3500, 3500, 3500, 4000], ca: [950, 950, 950, 950], mg: [350, 300, 300, 300], p: [550, 550, 550, 550], fe: [11, 16, 11, 16, 16], jod: [150, 150, 200, 200], cu: [1.6, 1.3, 1.5, 1.5], mn: [3, 3, 3, 3], bal: [25, 25, 25, 25], epadha: [.25, .25]}}
};
// Wert eines Landes für diese Person oder null; kcal = Energiebedarf der Person
function landwert(l, k, p, kcal) {
  const L = LAND[l]; if (!L) return null; if (l === 'de') return NAEHR[k].ref(p);
  const s = L.alt?.(k, p); if (s != null) return s; const w = L.w[k]; if (!w) return null;
  const i = k === 'fe' ? (p.still ? 4 : p.schwanger ? 3 : p.sex !== 'w' ? 0 : p.mens === 'ja' ? 1 : 2) : p.still ? 3 : p.schwanger ? 2 : p.sex === 'w' ? 1 : 0, v = w[i];
  return v == null ? null : v.mj ? v.mj * kcal * 4.184 / 1000 : v;
}

// Blutwerte: m/w = Bereich [unten, oben]; grau = Grenzbereich [von, bis]; alt = andere Einheiten [Name, Umrechnung]
// akut = darunter/darüber heute noch ärztlich klären; n = verknüpfte Nährstoffe
const x = f => v => v * f;
const BLUT = [
  ['Eisen und Blutbild', [
    {id: 'hb', n: 'Hämoglobin (Hb)', e: 'g/dl', m: [13, 17], w: [12, 16], akut: [8, 20], alt: {'mmol/l': x(1.611), 'g/l': x(.1)}, naehr: ['fe', 'b12', 'b9'], w1: 'Roter Blutfarbstoff, trägt den Sauerstoff.', t: 'Zu wenig heißt Blutarmut. Häufigster Grund ist Eisenmangel, möglich sind auch B12- oder Folatmangel und Blutverlust. Die Ursache gehört ärztlich geklärt.'},
    {id: 'ferritin', n: 'Ferritin', e: 'µg/l', m: [30, 300], w: [15, 200], grau: {w: [15, 30]}, alt: {'ng/ml': x(1)}, naehr: ['fe', 'vc'], w1: 'Eisenspeicher.', t: 'Sinkt lange vor dem Hb. Bei einer Entzündung steigt Ferritin und kann einen Mangel verdecken, deshalb gehört der CRP-Wert dazu.'},
    {id: 'eisen', n: 'Eisen im Serum', e: 'µg/dl', m: [55, 156], w: [33, 145], alt: {'µmol/l': x(5.585)}, naehr: ['fe'], w1: 'Momentaufnahme des Eisens im Blut.', t: 'Schwankt stark über den Tag. Allein sagt der Wert wenig, Ferritin ist aussagekräftiger.'},
    {id: 'tsat', n: 'Transferrinsättigung', e: '%', m: [15, 45], w: [15, 45], naehr: ['fe'], w1: 'Wie gut die Eisentransporter beladen sind.', t: 'Niedrig bei Eisenmangel. Dauerhaft hoch kann eine Eisenspeicherkrankheit anzeigen.'},
    {id: 'ery', n: 'Erythrozyten', e: 'Mio/µl', m: [4.3, 5.6], w: [4, 5.4], alt: {'/pl': x(1), 'T/l': x(1)}, naehr: ['fe', 'b12', 'b9'], w1: 'Rote Blutkörperchen.', t: 'Zusammen mit Hb und MCV beurteilen.'},
    {id: 'hkt', n: 'Hämatokrit', e: '%', m: [42, 50], w: [38, 44], alt: {'l/l': x(100)}, naehr: [], w1: 'Anteil der Zellen im Blut.', t: 'Steigt bei Flüssigkeitsmangel, sinkt bei Blutarmut.'},
    {id: 'mcv', n: 'MCV', e: 'fl', m: [80, 96], w: [80, 96], naehr: ['fe', 'b12', 'b9'], w1: 'Größe der roten Blutkörperchen.', t: 'Klein spricht eher für Eisenmangel, groß eher für B12- oder Folatmangel oder Alkohol.'},
    {id: 'leuko', n: 'Leukozyten', e: 'Tsd/µl', m: [3.8, 10.5], w: [3.8, 10.5], akut: [1, 30], alt: {'/nl': x(1), 'G/l': x(1), '/µl': x(.001)}, naehr: [], w1: 'Weiße Blutkörperchen, Abwehr.', t: 'Steigt oft bei Infekten, Rauchen oder Stress.'},
    {id: 'thrombo', n: 'Thrombozyten', e: 'Tsd/µl', m: [140, 345], w: [140, 345], akut: [50, 1000], alt: {'/nl': x(1), 'G/l': x(1), '/µl': x(.001)}, naehr: [], w1: 'Blutplättchen, Gerinnung.', t: 'Abweichungen ärztlich kontrollieren lassen.'}]],
  ['Vitamine und Spurenelemente', [
    {id: 'vitd', n: '25-OH-Vitamin-D', e: 'ng/ml', m: [20, 50], w: [20, 50], grau: [12, 20], alt: {'nmol/l': x(.4), 'µg/l': x(1)}, naehr: ['vd', 'ca'], w1: 'Vitamin-D-Vorrat.', t: 'Unter 12 ng/ml gilt als Mangel, 12 bis 20 als knapp, ab 20 als ausreichend, ab 50 als möglicherweise zu viel (Einteilung nach RKI). Im Winter fällt der Wert.'},
    {id: 'b12', n: 'Vitamin B12 gesamt', e: 'pg/ml', m: [200, 1000], w: [200, 1000], grau: [200, 400], alt: {'ng/l': x(1), 'pmol/l': x(1.355)}, naehr: ['b12'], w1: 'B12 im Blut, auch inaktives.', t: 'Zwischen 200 und 400 ist ein Mangel nicht ausgeschlossen. Dann hilft der Wert Holotranscobalamin.'},
    {id: 'holotc', n: 'Holotranscobalamin', e: 'pmol/l', m: [35, null], w: [35, null], grau: [35, 50], naehr: ['b12'], w1: 'Aktives B12, zeigt Mangel früher.', t: 'Unter 35 spricht für einen Mangel, 35 bis 50 ist Grenzbereich, darüber ist er unwahrscheinlich.'},
    {id: 'folat', n: 'Folsäure im Serum', e: 'ng/ml', m: [3, null], w: [3, null], grau: [3, 6], alt: {'µg/l': x(1), 'nmol/l': x(.4413)}, naehr: ['b9'], w1: 'Folatversorgung der letzten Tage.', t: 'Blattgemüse und Hülsenfrüchte heben den Wert. Bei B12-Mangel nie allein Folsäure nehmen, sie kann den Mangel verdecken.'},
    {id: 'hcy', n: 'Homocystein', e: 'µmol/l', naehr: ['b12', 'b9', 'b6'], w1: 'Steigt, wenn B12, Folat oder B6 fehlen.', t: 'Grenzwerte sind je nach Labor verschieden. Trag den Bereich aus deinem Befund ein.'},
    {id: 'zink', n: 'Zink im Serum', e: 'µg/dl', alt: {'µmol/l': x(6.54), 'mg/l': x(100)}, naehr: ['zn'], w1: 'Zink im Blut.', t: 'Schwankt mit Tageszeit und Entzündung. Trag den Bereich aus deinem Befund ein.'},
    {id: 'selen', n: 'Selen im Serum', e: 'µg/l', alt: {'µmol/l': x(78.96)}, naehr: [], w1: 'Schilddrüse und Zellschutz.', t: 'Selen in Lebensmitteln schwankt stark mit dem Boden, deshalb nennt der Bundeslebensmittelschlüssel keine Werte. Quellen: Fisch, Fleisch, Eier, Paranüsse. Trag den Bereich aus deinem Befund ein.'}]],
  ['Blutzucker', [
    {id: 'glu', n: 'Glukose nüchtern', e: 'mg/dl', m: [65, 125], w: [65, 125], grau: [100, 126], akut: [50, 250], alt: {'mmol/l': x(18.02)}, naehr: ['bal', 'zucker'], w1: 'Blutzucker nach mindestens 8 Stunden ohne Essen.', t: 'Unter 100 ist normal, 100 bis 125 eine Vorstufe, ab 126 besteht Verdacht auf Diabetes. Das muss ärztlich bestätigt werden.'},
    {id: 'hba1c', n: 'HbA1c', e: '%', m: [null, 6.4], w: [null, 6.4], grau: [5.7, 6.5], akut: [null, 10], alt: {'mmol/mol': v => v * .0915 + 2.15}, naehr: ['bal', 'zucker'], w1: 'Langzeitzucker der letzten zwei bis drei Monate.', t: 'Unter 5,7 % ist normal, 5,7 bis 6,4 % eine Vorstufe, ab 6,5 % besteht Verdacht auf Diabetes. Bewegung, Ballaststoffe und weniger Süßgetränke helfen.'}]],
  ['Blutfette', [
    {id: 'ldl', n: 'LDL-Cholesterin', e: 'mg/dl', m: [null, 160], w: [null, 160], grau: [100, 160.01], alt: {'mmol/l': x(38.67)}, naehr: ['sfa', 'bal'], w1: 'Lagert sich in Gefäßen ab.', t: 'Der Zielwert hängt von deinem Risiko ab: Nach einem Infarkt oder bei Diabetes liegt er deutlich unter 100. Weniger gesättigte Fette, mehr Hafer, Hülsenfrüchte und Rapsöl senken LDL.'},
    {id: 'chol', n: 'Cholesterin gesamt', e: 'mg/dl', m: [null, 200], w: [null, 200], alt: {'mmol/l': x(38.67)}, naehr: ['sfa', 'bal'], w1: 'Summe aller Cholesterinarten.', t: 'Allein wenig aussagekräftig. LDL, HDL und Triglyzeride sagen mehr.'},
    {id: 'hdl', n: 'HDL-Cholesterin', e: 'mg/dl', m: [35, null], w: [45, null], alt: {'mmol/l': x(38.67)}, naehr: [], w1: 'Transportiert Cholesterin zur Leber.', t: 'Bewegung und Nichtrauchen heben HDL etwas.'},
    {id: 'tg', n: 'Triglyzeride', e: 'mg/dl', m: [null, 150], w: [null, 150], akut: [null, 1000], alt: {'mmol/l': x(88.57)}, naehr: ['zucker', 'alk', 'epadha'], w1: 'Nahrungsfette im Blut.', t: 'Steigen durch Zucker, Alkohol und Übergewicht, und wenn du vor der Abnahme gegessen hast.'},
    {id: 'lpa', n: 'Lipoprotein (a)', e: 'mg/l', m: [null, 300], w: [null, 300], alt: {'mg/dl': x(10)}, naehr: [], w1: 'Erblicher Risikofaktor.', t: 'Lässt sich durch Essen kaum ändern. Eine Messung im Leben reicht meist.'}]],
  ['Leber', [
    {id: 'ggt', n: 'Gamma-GT', e: 'U/l', m: [null, 60], w: [null, 40], naehr: ['alk'], w1: 'Leber und Gallenwege.', t: 'Reagiert empfindlich auf Alkohol, Medikamente und Fettleber.'},
    {id: 'gpt', n: 'GPT (ALT)', e: 'U/l', m: [null, 50], w: [null, 35], akut: [null, 500], naehr: ['alk', 'zucker'], w1: 'Leberzellen.', t: 'Oft erhöht bei Fettleber. Auch Medikamente und harter Sport kommen infrage.'},
    {id: 'got', n: 'GOT (AST)', e: 'U/l', m: [null, 50], w: [null, 35], akut: [null, 500], naehr: ['alk'], w1: 'Leber und Muskeln.', t: 'Steigt auch nach intensivem Training.'},
    {id: 'ap', n: 'Alkalische Phosphatase', e: 'U/l', m: [40, 130], w: [35, 105], naehr: [], w1: 'Gallenwege und Knochen.', t: 'In der Schwangerschaft höher.'},
    {id: 'bili', n: 'Bilirubin gesamt', e: 'mg/dl', m: [.1, 1.2], w: [.1, 1.2], akut: [null, 5], alt: {'µmol/l': x(.0585)}, naehr: [], w1: 'Abbauprodukt des Blutfarbstoffs.', t: 'Leicht erhöht ist es oft bei der harmlosen Veranlagung Morbus Meulengracht, besonders nach Fasten.'}]],
  ['Nieren und Harnsäure', [
    {id: 'krea', n: 'Kreatinin', e: 'mg/dl', m: [.67, 1.17], w: [.51, .95], akut: [null, 3], alt: {'µmol/l': x(.01131)}, naehr: ['ew'], w1: 'Filterleistung der Nieren.', t: 'Hängt von der Muskelmasse ab. Kreatinpulver und viel Fleisch heben den Wert.'},
    {id: 'gfr', n: 'eGFR', e: 'ml/min', m: [60, null], w: [60, null], grau: [60, 90], akut: [15, null], naehr: ['ew', 'salz'], w1: 'Geschätzte Filterrate der Nieren.', t: 'Ab 90 ist normal, 60 bis 89 ist im Alter häufig. Unter 60 über drei Monate spricht für eine Nierenkrankheit.'},
    {id: 'hst', n: 'Harnstoff', e: 'mg/dl', m: [17, 43], w: [17, 43], akut: [null, 200], alt: {'mmol/l': x(6.006)}, naehr: ['ew', 'wasser'], w1: 'Endprodukt des Eiweißabbaus.', t: 'Steigt bei viel Eiweiß und wenig Trinken.'},
    {id: 'hs', n: 'Harnsäure', e: 'mg/dl', m: [3, 7], w: [2.5, 6], alt: {'µmol/l': x(.01681)}, naehr: ['alk', 'zucker'], w1: 'Zu viel kann Gicht auslösen.', t: 'Innereien, viel Fleisch, Bier und Fruchtzucker in Getränken heben den Wert.'}]],
  ['Elektrolyte', [
    {id: 'na', n: 'Natrium', e: 'mmol/l', m: [135, 145], w: [135, 145], akut: [125, 155], naehr: ['salz', 'wasser'], w1: 'Wasserhaushalt.', t: 'Zeigt meist den Wasserhaushalt, nicht wie salzig du isst.'},
    {id: 'k', n: 'Kalium', e: 'mmol/l', m: [3.6, 4.8], w: [3.6, 4.8], akut: [3, 6], naehr: ['k'], w1: 'Herz und Muskeln.', t: 'Viele Blutdruck- und Wassertabletten verschieben den Wert. Erhöht oft auch durch eine schwierige Blutabnahme.'},
    {id: 'ca', n: 'Calcium', e: 'mg/dl', m: [8.8, 10.4], w: [8.8, 10.4], akut: [7, 13], alt: {'mmol/l': x(4.008)}, naehr: ['ca', 'vd'], w1: 'Wird vom Körper streng geregelt.', t: 'Sagt nichts darüber, ob du genug Calcium isst, weil der Körper es sonst aus den Knochen holt.'},
    {id: 'mg', n: 'Magnesium', e: 'mg/dl', m: [1.7, 2.7], w: [1.7, 2.7], akut: [1, 5], alt: {'mmol/l': x(2.431)}, naehr: ['mg'], w1: 'Muskeln und Nerven.', t: 'Nur etwa 1 % des Magnesiums ist im Blut. Ein normaler Wert schließt einen Mangel nicht ganz aus.'},
    {id: 'phos', n: 'Phosphat', e: 'mg/dl', m: [2.6, 4.5], w: [2.6, 4.5], akut: [1, 9], alt: {'mmol/l': x(3.097)}, naehr: ['p'], w1: 'Knochen und Nieren.', t: 'Erhöht vor allem bei Nierenschwäche.'}]],
  ['Schilddrüse, Entzündung, Eiweiß', [
    {id: 'tsh', n: 'TSH', e: 'mU/l', m: [.4, 4], w: [.4, 4], akut: [null, 50], alt: {'µU/ml': x(1), 'µIU/ml': x(1), 'mIU/l': x(1)}, naehr: ['jod'], w1: 'Steuerhormon der Schilddrüse.', t: 'Hoch spricht eher für eine Unterfunktion, niedrig für eine Überfunktion. Hoch dosiertes Biotin verfälscht den Test.'},
    {id: 'ft4', n: 'fT4', e: 'ng/dl', m: [.93, 1.7], w: [.93, 1.7], alt: {'pmol/l': x(.0777)}, naehr: ['jod'], w1: 'Freies Schilddrüsenhormon.', t: 'Zusammen mit TSH beurteilen.'},
    {id: 'ft3', n: 'fT3', e: 'pg/ml', m: [2, 4.4], w: [2, 4.4], alt: {'pmol/l': x(.651)}, naehr: ['jod'], w1: 'Aktives Schilddrüsenhormon.', t: 'Zusammen mit TSH beurteilen.'},
    {id: 'crp', n: 'CRP', e: 'mg/l', m: [null, 5], w: [null, 5], akut: [null, 100], alt: {'mg/dl': x(10)}, naehr: [], w1: 'Entzündungswert.', t: 'Steigt bei Infekten schnell an. Dann sind auch Ferritin und Zink schlecht zu beurteilen.'},
    {id: 'alb', n: 'Albumin', e: 'g/dl', m: [3.5, 5.3], w: [3.5, 5.3], akut: [2, null], alt: {'g/l': x(.1)}, naehr: ['ew'], w1: 'Wichtigstes Bluteiweiß.', t: 'Niedrig bei Leber- oder Nierenkrankheit, Entzündung oder Mangelernährung.'}]]
];
const MARKER = Object.fromEntries(BLUT.flatMap(g => g[1]).map(b => [b.id, b]));

// Gängige Lebensmittel: Code | kurzer Name | Gramm je Portion | Portionsname
const BEKANNT = `F110100|Apfel|150|1 Stück
F503100|Banane|120|1 Stück
F603100|Orange|150|1 Stück
F606100|Mandarine|60|1 Stück
F514100|Kiwi|70|1 Stück
F301100|Erdbeeren|150|1 Schale
F304100|Heidelbeeren|125|1 Schale
F302100|Himbeeren|125|1 Schale
F323100|Schwarze Johannisbeeren|125|1 Schale
F310100|Weintrauben|125|1 Handvoll
F130100|Birne|150|1 Stück
F516100|Mango|150|½ Stück
F501100|Ananas|125|2 Scheiben
F535100|Wassermelone|200|1 Stück
F502100|Avocado|80|½ Stück
F504400|Datteln, getrocknet|30|4 Stück
F220400|Pflaumen, getrocknet|30|4 Stück
G561100|Tomate|80|1 Stück
G520100|Gurke|100|¼ Stück
G543100|Paprika, rot|150|1 Stück
G541100|Paprika, grün|150|1 Stück
G620100|Karotte, roh|80|1 Stück
G620132|Karotten, gekocht|150|1 Portion
G312132|Brokkoli, gekocht|200|1 Portion
G311132|Blumenkohl, gekocht|200|1 Portion
G332132|Rosenkohl, gekocht|200|1 Portion
G322132|Grünkohl, gekocht|200|1 Portion
G210132|Spinat, gekocht|200|1 Portion
G211100|Spinat, roh|50|1 Handvoll
G104100|Feldsalat|50|1 Portion
G105100|Kopfsalat|50|1 Portion
G130100|Rucola|30|1 Handvoll
G342100|Weißkohl, roh|150|1 Portion
G345902|Sauerkraut|150|1 Portion
G613132|Rote Bete, gekocht|150|1 Portion
G582152|Zucchini, gedünstet|200|1 Portion
G710132|Grüne Bohnen, gekocht|200|1 Portion
G760132|Erbsen, gekocht|150|1 Portion
G480100|Zwiebel|40|½ Stück
G250100|Petersilie|5|1 EL
K701152|Champignons, gedünstet|150|1 Portion
K120134|Pellkartoffeln|250|3 Stück
K110132|Kartoffeln, gekocht|250|3 Stück
K420132|Süßkartoffel, gekocht|200|1 Stück
X654042|Pommes frites|150|1 Portion
G770432|Kichererbsen, gekocht|150|1 Portion
H742132|Kidneybohnen, gekocht|150|1 Portion
X572153|Linsengemüse|250|1 Portion
H960000|Hummus|40|2 EL
H861000|Tofu|125|1 Portion
H841100|Sojadrink|200|1 Glas
C660000|Haferdrink|200|1 Glas
B101000|Vollkornbrot|50|1 Scheibe
B121000|Roggenvollkornbrot|50|1 Scheibe
B271000|Roggenmischbrot|45|1 Scheibe
B511000|Weizenbrötchen|60|1 Stück
B723100|Laugengebäck|80|1 Stück
D771600|Croissant|70|1 Stück
C133000|Haferflocken|50|5 EL
C512300|Müsli ohne Zucker|60|1 Portion
C515400|Cornflakes|30|1 Portion
X820162|Reis, gekocht|180|1 Portion
C351032|Naturreis, gekocht|180|1 Portion
E401032|Nudeln, gekocht|200|1 Portion
E500032|Vollkornnudeln, gekocht|200|1 Portion
C320032|Buchweizen, gekocht|180|1 Portion
C334032|Hirse, gekocht|180|1 Portion
C118032|Quinoa, gekocht|180|1 Portion
C119132|Bulgur, gekocht|180|1 Portion
M111300|Vollmilch 3,5 %|200|1 Glas
M111200|Milch 1,5 %|200|1 Glas
M141300|Naturjoghurt 3,5 %|150|1 Becher
Zgrjog10|Griechischer Joghurt, 10 % Fett|150|1 Becher
Zelinashonig|Elinas griechischer Joghurt mit Honig|150|1 Becher
M710100|Skyr|150|1 Portion
M713100|Magerquark|150|1 Portion
M711300|Körniger Frischkäse|100|½ Becher
M130200|Kefir, fettarm|200|1 Glas
M150000|Buttermilch|200|1 Glas
M172500|Saure Sahne|30|1 EL
M402600|Gouda|30|1 Scheibe
M304600|Emmentaler|30|1 Scheibe
M032100|Mozzarella|60|½ Kugel
M012200|Feta|50|1 Portion
M306400|Parmesan|15|1 EL
E111132|Ei, gekocht|55|1 Stück
Y720163|Rührei|120|2 Eier
Q611000|Butter|10|1 Portion
Q180000|Rapsöl|10|1 EL
Q120000|Olivenöl|10|1 EL
Q160000|Leinöl|10|1 EL
Q320000|Sonnenblumenöl|10|1 EL
H120100|Walnüsse|25|1 Handvoll
H210100|Mandeln|25|1 Handvoll
H130100|Haselnüsse|25|1 Handvoll
H170100|Cashewkerne|25|1 Handvoll
H110600|Erdnüsse|25|1 Handvoll
H310100|Kürbiskerne|20|2 EL
H430100|Sonnenblumenkerne|20|2 EL
H420100|Sesam|10|1 EL
H410400|Leinsamen, geschrotet|15|1 EL
H480100|Chia-Samen|15|1 EL
V416172|Hähnchenbrust, gegrillt|125|1 Portion
V486172|Putenbrust, gegrillt|125|1 Portion
U010142|Rinderhack, gebraten|125|1 Portion
U131172|Rindersteak, gegrillt|150|1 Portion
U541172|Schweineschnitzel, gegrillt|125|1 Portion
Y1A1000|Rindergulasch|300|1 Portion
Y036122|Frikadelle|100|1 Stück
Y021312|Bratwurst|120|1 Stück
V531182|Rinderleber, gebraten|125|1 Portion
W140000|Salami|20|3 Scheiben
W424000|Kochschinken|30|1 Scheibe
W327000|Leberwurst|25|1 EL
T410082|Lachs, gebraten|125|1 Filet
T410600|Räucherlachs|50|2 Scheiben
T102132|Hering, gegart|125|1 Portion
T107600|Makrele, geräuchert|100|1 Portion
T207152|Seelachs, gedünstet|150|1 Filet
T121172|Thunfisch, gegrillt|125|1 Portion
T792132|Miesmuscheln, gekocht|100|1 Portion
X912033|Pizza Margherita|350|1 Stück
Y921062|Döner Kebab|350|1 Stück
Y943032|Currywurst|200|1 Portion
X730033|Lasagne|350|1 Portion
X469033|Borschtsch|350|1 Teller
Y038213|Bolognese-Sauce|150|1 Portion
S500000|Schokolade|20|4 Stückchen
S361000|Fruchtgummi|25|10 Stück
K280100|Kartoffelchips|30|1 Handvoll
F850100|Bananenchips|25|1 Handvoll
G995000|Nori-Blätter, geröstet|3|1 Blatt
X9A3050|Grissini|15|3 Stangen
C532700|Reiswaffeln|15|2 Stück
K290100|Kartoffelchips, fettreduziert|30|1 Handvoll
C546000|Tortillachips (Nachos)|30|1 Handvoll
D041000|Erdnussflips|30|1 Handvoll
D064000|Salzstangen und Salzbrezeln|20|10 Stangen
C518000|Popcorn, gesalzen|20|1 kleine Schale
C519000|Popcorn, süß|20|1 kleine Schale
D050000|Cracker|20|5 Stück
H110700|Erdnüsse, geröstet und gesalzen|25|1 Handvoll
S311000|Bonbon, hart|5|1 Bonbon
S320000|Bonbon, gefüllt|6|1 Bonbon
S330000|Kaubonbon|5|1 Bonbon
S332000|Sahnebonbon|5|1 Bonbon
S341000|Bonbon, zuckerfrei|3|1 Bonbon
S342000|Fruchtgummi, zuckerfrei|25|10 Stück
S410000|Lakritz|20|1 Handvoll
S372000|Marshmallow|7|1 Stück
S582200|Schokokuss|25|1 Stück
S610000|Praline|12.5|1 Stück
S539900|Vollmilchschokolade|20|4 Stückchen
S560000|Zartbitterschokolade|20|4 Stückchen
S580000|Weiße Schokolade|20|4 Stückchen
S464000|Schokolinsen|20|1 Handvoll
S420000|Marzipan|20|1 Stück
S640000|Rumkugel|20|1 Stück
S465000|Gebrannte Mandeln|25|1 Handvoll
S680000|Eiskonfekt|10|1 Stück
S830000|Müsliriegel|25|1 Riegel
S241000|Vanilleeis|75|1 Kugel
S120000|Honig|20|1 EL
S132000|Konfitüre|20|1 EL
S145000|Nuss-Nougat-Creme|20|1 EL
S111000|Zucker|5|1 TL
R114000|Jodsalz|1|1 Prise
R141100|Tomatenketchup|20|1 EL
N110000|Leitungswasser|250|1 Glas
N120000|Mineralwasser|250|1 Glas
N410100|Kaffee|150|1 Tasse
N630000|Schwarzer Tee|200|1 Tasse
N610100|Grüner Tee|200|1 Tasse
N720100|Kräutertee|200|1 Tasse
F603600|Orangensaft|200|1 Glas
N330000|Cola|330|1 Dose
P163000|Pils|500|1 Flasche
P163100|Pils, alkoholfrei|500|1 Flasche
P2A3000|Rotwein, trocken|200|1 Glas`.split('\n').map(z => { const [c, n, g, p] = z.split('|'); return {c, n, g: +g, p}; });

const NASCH = ['K280100','S361000','S500000','K290100','C546000','D041000','D064000','C518000','C519000','D050000','H110700','S311000','S320000','S330000','S332000','S341000','S342000','S410000','S372000','S582200','S610000','S539900','S560000','S580000','S464000','S420000','S640000','S465000','S680000','S830000'];
const AUCH = {halva: 'chalwa', helva: 'chalwa', semki: 'semetschki', gummibarchen: 'fruchtgummi', schokokusse: 'schokokuss', negerkuss: 'schokokuss', bonbons: 'bonbon', pralinen: 'praline', salzstange: 'salzstangen', sussigkeiten: 'sussigkeit', huttenkase: 'korniger frischkase', brokkoli: 'broccoli', nudeln: 'teigwaren', nudel: 'teigwaren', spaghetti: 'teigwaren', pasta: 'teigwaren', mohre: 'karotte', mohren: 'karotte', semmel: 'brotchen', topfen: 'quark', tworog: 'quark', smetana: 'saure sahne', gretschka: 'buchweizen', bulette: 'frikadelle', apfelsine: 'orange', eier: 'ei', schinken: 'schinken', hackfleisch: 'hack', putenbrust: 'pute brust', hahnchenbrust: 'hahnchen brust', leitungswasser: 'trinkwasser', chips: 'chips', porree: 'lauch', kartoffelbrei: 'kartoffelpuree', schnitzel: 'schnitzel'};

// Präparate-Vorlagen: Mengen je Tagesdosis
const PRAEP = [
  {name: 'Vitamin D 20 µg (800 I.E.)', w: {vd: 20}}, {name: 'Vitamin B12', w: {b12: 25}}, {name: 'Magnesium', w: {mg: 250}},
  {name: 'Folsäure 400 µg', w: {fs: 400}}, {name: 'Jod 100 µg', w: {jod: 100}}, {name: 'Zink', w: {zn: 5}},
  {name: 'Omega-3 (Fisch- oder Algenöl)', w: {epadha: .25}}, {name: 'Vitamin C', w: {vc: 100}}];

const QUELLEN = [
  ['Lexikon: eigene Texte, Fakten zu Mangel und Überdosierung geprüft mit MSD Manual, Vitamine', 'https://www.msdmanuals.com/de/profi/ern%C3%A4hrungsbedingte-st%C3%B6rungen/vitaminmangel-abh%C3%A4ngigkeit-und-intoxikation/%C3%BCberblick-%C3%BCber-vitamine'],
  ['Lexikon: MSD Manual, Spurenelemente', 'https://www.msdmanuals.com/de/profi/ern%C3%A4hrungsbedingte-st%C3%B6rungen/mineralstoffmangel-und-intoxikation/mineralstoff%C3%BCbersicht'],
  ['Lexikon: Mangan, Verbraucherzentrale', 'https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/nahrungsergaenzungsmittel-mangan-das-muessen-sie-darueber-wissen-46588'],
  ['Lexikon: Koffein, Bundesinstitut für Risikobewertung', 'https://www.bfr.bund.de/fragen-und-antworten/thema/fragen-und-antworten-zu-koffein-und-koffeinhaltigen-lebensmitteln-einschliesslich-energy-drinks/'],
  ['Süßigkeiten, Chips und Kekse mit Markennamen: Kalorien und Hauptnährstoffe nach Packungsangaben aus Herstellerseiten, Onlineshops und Open Food Facts (Lizenz ODbL). Snacks aus Russland, der Türkei und anderen Ländern teils nach Angaben von Onlineshops, teils aus typischen Zutaten berechnet. Einzelne fehlende Werte sowie Vitamine und Mineralstoffe stammen vom ähnlichsten Lebensmittel im BLS 4.0. Rezepturen können sich ändern, im Zweifel gilt die Packung.', 'https://de.openfoodfacts.org/'],
  ['Griechischer Joghurt: 0 und 2 % Fett nach USDA FoodData Central; 10 % Fett: Durchschnitt von Packungsangaben, Vitamine und Mineralstoffe vom Sahnejoghurt aus dem BLS 4.0. Elinas: Packungsangaben, Vitamine und Mineralstoffe geschätzt.', 'https://fdc.nal.usda.gov/'],
  ['Gerichte aus aller Welt: eigene Rezepte von Vitamika, Nährwerte daraus mit dem BLS 4.0 berechnet. Richtwerte, keine Messwerte.', 'https://www.blsdb.de'],
  ['Lebensmittel und Nährwerte: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS) 4.0, Lizenz CC BY 4.0. Auszug, Einheiten umgerechnet; Spuren zählen als 0.', 'https://www.blsdb.de'],
  ['Produkte per Barcode: Open Food Facts, Lizenz ODbL. Die Angaben tragen Freiwillige ein.', 'https://de.openfoodfacts.org'],
  ['Vitamine, Tagesbedarf nach DGE/ÖGE', 'https://www.gesundheit.gv.at/leben/ernaehrung/info/tagesbedarf-vitamine.html'],
  ['Mineralstoffe, Tagesbedarf nach DGE/ÖGE', 'https://www.gesundheit.gv.at/leben/ernaehrung/info/mineralstoffe-tagesbedarf.html'],
  ['Jod, DGE-Referenzwert 2025', 'https://www.dge.de/wissenschaft/referenzwerte/jod/'],
  ['Vitamin E, DGE-Referenzwert 2024', 'https://www.dge.de/wissenschaft/referenzwerte/vitamin-e/'],
  ['Obergrenzen: Europäische Behörde für Lebensmittelsicherheit (EFSA), August 2025', 'https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf'],
  ['Laborbereiche: ADAC, Laborwerte. Einzelne Bereiche ergänzt nach üblichen Laborangaben', 'https://www.adac.de/gesundheit/gesund-unterwegs/vorsorge/laborwerte/'],
  ['Vitamin-D-Einteilung nach RKI: Verbraucherzentrale', 'https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/vitamin-dversorgung-in-deutschland-80200'],
  ['Vitamin B12 und Holotranscobalamin: LADR, Oktober 2025', 'https://www.ladr.de/fileadmin/migrated/_02_pdfs/01_medizin/03_information/ladr-informiert/114320_LADR_Info_232_Vitamin_B12_Mangel_Web.pdf'],
  ['Blutzucker-Grenzwerte: Gesundheitsportal Österreich', 'https://www.gesundheit.gv.at/krankheiten/stoffwechsel/diabetes/diagnose'],
  ...Object.values(LAND).filter(l => l.url).map(l => [`Tagesbedarf ${l.n}: ${l.q}`, l.url]),
  ['Mineralstoffe USA und Kanada: National Library of Medicine', 'https://www.ncbi.nlm.nih.gov/books/NBK545442/table/appJ_tab3/?report=objectonly']];
/* Obst, Gemüse und Salat roh: Code|Deutsch|Englisch|Russisch|Gramm|Portion (Nummer in ROHP)|o = Obst, g = Gemüse, s = Salat und Kräuter.
   Grüne Bohnen und andere roh giftige Sorten fehlen hier absichtlich. */
const ROHP = ['1 Stück', '1 Handvoll', '1 Portion', '½ Stück', '1 EL', '1 Zehe', '¼ Stück', '5 Stück', '1 Stange', '1 Schale', '1 Scheibe', '2 Scheiben'];
const ROH = `F110100|Apfel|Apple|Яблоко|150|0|o
F130100|Birne|Pear|Груша|150|0|o
F503100|Banane|Banana|Банан|120|0|o
F603100|Orange|Orange|Апельсин|150|0|o
F607100|Clementine|Clementine|Клементин|60|0|o
F606100|Mandarine|Mandarin|Мандарин|60|0|o
F604100|Grapefruit|Grapefruit|Грейпфрут|150|3|o
F605100|Pampelmuse, Pomelo|Pomelo|Помело|150|2|o
F601100|Zitrone|Lemon|Лимон|60|0|o
F602100|Limette|Lime|Лайм|40|0|o
F613100|Kumquat|Kumquat|Кумкват|50|7|o
F514100|Kiwi|Kiwi|Киви|70|0|o
F501100|Ananas|Pineapple|Ананас|125|11|o
F516100|Mango|Mango|Манго|150|3|o
F517100|Papaya|Papaya|Папайя|150|3|o
F507100|Kaki|Persimmon|Хурма|180|0|o
F506100|Granatapfel|Pomegranate|Гранат|125|3|o
F508100|Maracuja|Passion fruit|Маракуйя|25|0|o
F505100|Feige|Fig|Инжир|50|0|o
F504100|Dattel, frisch|Date, fresh|Финик свежий|20|0|o
F515100|Litschi|Lychee|Личи|50|7|o
F559100|Rambutan|Rambutan|Рамбутан|50|7|o
F564100|Mangostane|Mangosteen|Мангостин|60|0|o
F513100|Guave|Guava|Гуава|60|0|o
F553100|Sternfrucht|Star fruit|Карамбола|80|0|o
F556100|Kaktusfeige|Prickly pear|Опунция|80|0|o
F524100|Cherimoya|Cherimoya|Черимойя|150|3|o
F549100|Jackfrucht|Jackfruit|Джекфрут|125|2|o
F535100|Wassermelone|Watermelon|Арбуз|200|0|o
F533100|Honigmelone|Honeydew melon|Дыня|200|0|o
F532100|Netzmelone, Cantaloupe|Cantaloupe|Дыня канталупа|200|0|o
F203100|Pfirsich|Peach|Персик|120|0|o
F202100|Nektarine|Nectarine|Нектарин|120|0|o
F201100|Aprikose|Apricot|Абрикос|45|0|o
F220100|Pflaume|Plum|Слива|40|0|o
F223100|Zwetschge|Damson plum|Слива венгерка|30|0|o
F224100|Mirabelle|Mirabelle plum|Мирабель|100|1|o
F211100|Süßkirsche|Sweet cherry|Черешня|125|1|o
F212100|Sauerkirsche|Sour cherry|Вишня|125|1|o
F301100|Erdbeeren|Strawberries|Клубника|150|9|o
F302100|Himbeeren|Raspberries|Малина|125|9|o
F303100|Brombeeren|Blackberries|Ежевика|125|9|o
F304100|Heidelbeeren|Blueberries|Черника, голубика|125|9|o
F305100|Stachelbeeren|Gooseberries|Крыжовник|125|9|o
F321100|Johannisbeeren, rot|Red currants|Красная смородина|125|9|o
F323100|Johannisbeeren, schwarz|Black currants|Чёрная смородина|125|9|o
F401100|Preiselbeeren|Lingonberries|Брусника|50|1|o
F407100|Moosbeeren|Cranberries|Клюква|50|1|o
F405100|Sanddornbeeren|Sea buckthorn|Облепиха|30|1|o
F552100|Physalis|Physalis|Физалис|50|1|o
F331100|Maulbeeren|Mulberries|Шелковица|125|9|o
F310100|Weintrauben|Grapes|Виноград|125|1|o
F140100|Quitte|Quince|Айва|120|0|o
F502100|Avocado|Avocado|Авокадо|80|3|o
G520100|Gurke|Cucumber|Огурец|100|6|g
G561100|Tomate|Tomato|Помидор, томат|80|0|g
G543100|Paprika, rot|Bell pepper, red|Перец сладкий красный|150|0|g
G542100|Paprika, gelb|Bell pepper, yellow|Перец сладкий жёлтый|150|0|g
G541100|Paprika, grün|Bell pepper, green|Перец сладкий зелёный|150|0|g
G554100|Peperoni, Chili, rot|Chilli, red|Острый перец красный|10|0|g
G553100|Peperoni, Chili, grün|Chilli, green|Острый перец зелёный|10|0|g
G620100|Karotte|Carrot|Морковь|80|0|g
G691100|Radieschen|Radishes|Редис|50|7|g
G680100|Rettich|Radish, white|Редька, дайкон|100|2|g
G331100|Kohlrabi|Kohlrabi|Кольраби|150|3|g
G582100|Zucchini|Courgette|Кабачок, цукини|150|3|g
G613100|Rote Bete|Beetroot|Свёкла|100|0|g
G660100|Knollensellerie|Celeriac|Корень сельдерея|100|2|g
G220100|Staudensellerie|Celery|Сельдерей стебель|50|8|g
G430100|Fenchel|Fennel|Фенхель|120|3|g
G311100|Blumenkohl|Cauliflower|Цветная капуста|150|2|g
G312100|Brokkoli|Broccoli|Брокколи|150|2|g
G350100|Romanesco|Romanesco|Романеско|150|2|g
G342100|Weißkohl|White cabbage|Белокочанная капуста|150|2|g
G341100|Rotkohl|Red cabbage|Краснокочанная капуста|150|2|g
G344100|Spitzkohl|Pointed cabbage|Остроконечная капуста|150|2|g
G343100|Wirsing|Savoy cabbage|Савойская капуста|150|2|g
G321100|Chinakohl|Chinese cabbage|Пекинская капуста|100|2|g
G324100|Pak Choi|Pak choi|Пак-чой|100|2|g
G480100|Zwiebel|Onion|Лук репчатый|40|3|g
G485100|Schalotte|Shallot|Лук-шалот|25|0|g
G482100|Frühlingszwiebel, Lauchzwiebel|Spring onion|Зелёный лук|15|0|g
G470100|Lauch, Porree|Leek|Лук-порей|150|8|g
G490100|Knoblauch|Garlic|Чеснок|3|5|g
G640100|Pastinake|Parsnip|Пастернак|100|0|g
G611100|Steckrübe|Swede|Брюква|150|2|g
G614100|Weiße Rübe|Turnip|Репа|100|0|g
G630100|Meerrettich|Horseradish|Хрен|10|4|g
G581100|Kürbis|Pumpkin|Тыква|150|2|g
G570100|Zuckermais|Sweetcorn|Кукуруза|150|2|g
G760100|Erbsen, grün|Green peas|Горошек зелёный|50|1|g
G761100|Zuckerschoten|Sugar snap peas|Сахарный горошек|50|1|g
G450100|Spargel|Asparagus|Спаржа|200|2|g
G105100|Kopfsalat|Lettuce|Салат кочанный|50|2|s
G103100|Eisbergsalat|Iceberg lettuce|Салат айсберг|50|2|s
G107100|Romanasalat|Romaine lettuce|Салат романо|50|2|s
G108100|Pflücksalat|Loose-leaf lettuce|Салат листовой|50|2|s
G104100|Feldsalat|Lamb's lettuce|Салат корн, полевой|50|2|s
G130100|Rucola|Rocket|Руккола|30|1|s
G102100|Endivie|Endive|Эндивий|50|2|s
G101100|Chicorée|Chicory|Цикорий салатный|100|0|s
G106100|Radicchio|Radicchio|Радиккьо|50|2|s
G211100|Spinat|Spinach|Шпинат|50|1|s
G230100|Mangold|Chard|Мангольд|50|1|s
G263100|Sauerampfer|Sorrel|Щавель|30|1|s
G250100|Petersilie|Parsley|Петрушка|5|4|s
G081100|Schnittlauch|Chives|Шнитт-лук|5|4|s
G280100|Kresse|Cress|Кресс-салат|5|4|s
G492100|Bärlauch|Wild garlic|Черемша|10|1|s`.split('\n').map(z => z.split('|')).map(([c, de, en, ru, g, p, t]) => ({c, de, en, ru, g: +g, p: ROHP[p], t}));
// Russische Namen der bekannten Lebensmittel, damit die Suche sie in jeder Sprache findet
const RUS = 'F504400:Финики сушёные;F220400:Чернослив;G620132:Морковь варёная;G312132:Брокколи варёная;G311132:Цветная капуста варёная;G332132:Брюссельская капуста варёная;G322132:Кудрявая капуста (кале) варёная;G210132:Шпинат варёный;G345902:Квашеная капуста немецкая;G613132:Свёкла варёная;G582152:Кабачок тушёный;G710132:Стручковая фасоль варёная;G760132:Горошек варёный;K701152:Шампиньоны тушёные;K120134:Картофель в мундире;K110132:Картофель варёный;K420132:Батат варёный;X654042:Картофель фри;G770432:Нут варёный;H742132:Красная фасоль варёная;X572153:Чечевица тушёная;H960000:Хумус;H861000:Тофу;H841100:Соевый напиток;C660000:Овсяный напиток;B101000:Хлеб цельнозерновой;B121000:Хлеб ржаной цельнозерновой;B271000:Хлеб ржано-пшеничный (серый);B511000:Булочка пшеничная;B723100:Брецель;D771600:Круассан;C133000:Овсяные хлопья;C512300:Мюсли без сахара;C515400:Кукурузные хлопья;X820162:Рис варёный;C351032:Бурый рис варёный;E401032:Макароны варёные;E500032:Макароны цельнозерновые варёные;C320032:Гречка варёная;C334032:Пшено варёное;C118032:Киноа варёная;C119132:Булгур варёный;M111300:Молоко 3,5 %;M111200:Молоко 1,5 %;M141300:Йогурт натуральный 3,5 %;Zgrjog10:Греческий йогурт, 10 %;Zelinashonig:Греческий йогурт Elinas с мёдом;M710100:Скир;M713100:Творог обезжиренный (кварк);M711300:Зернёный творог;M130200:Кефир нежирный;M150000:Пахта;M172500:Сметана;M402600:Сыр гауда;M304600:Сыр эмменталь;M032100:Моцарелла;M012200:Фета;M306400:Пармезан;E111132:Яйцо варёное;Y720163:Яичница-болтунья;Q611000:Масло сливочное;Q180000:Рапсовое масло;Q120000:Оливковое масло;Q160000:Льняное масло;Q320000:Подсолнечное масло;H120100:Грецкие орехи;H210100:Миндаль;H130100:Фундук;H170100:Кешью;H110600:Арахис;H310100:Тыквенные семечки;H430100:Семечки подсолнуха;H420100:Кунжут;H410400:Льняное семя дроблёное;H480100:Семена чиа;V416172:Куриная грудка гриль;V486172:Грудка индейки гриль;U010142:Говяжий фарш жареный;U131172:Стейк говяжий;U541172:Свиной шницель гриль;Y1A1000:Гуляш говяжий;Y036122:Котлета немецкая (фрикаделле);Y021312:Колбаска жареная (братвурст);V531182:Говяжья печень жареная;W140000:Салями;W424000:Ветчина варёная;W327000:Ливерная колбаса;T410082:Лосось жареный;T410600:Лосось копчёный;T102132:Сельдь приготовленная;T107600:Скумбрия копчёная;T207152:Сайда на пару;T121172:Тунец гриль;T792132:Мидии варёные;X912033:Пицца Маргарита;Y921062:Дёнер-кебаб;Y943032:Карривурст;X730033:Лазанья;X469033:Борщ (немецкая база);Y038213:Соус болоньезе;S500000:Шоколад;S361000:Жевательный мармелад;K280100:Чипсы картофельные;F850100:Банановые чипсы;G995000:Нори жареные;X9A3050:Гриссини;C532700:Рисовые хлебцы;K290100:Чипсы с меньшим содержанием жира;C546000:Чипсы начос;D041000:Арахисовые палочки (флипсы);D064000:Солёная соломка;C518000:Попкорн солёный;C519000:Попкорн сладкий;D050000:Крекеры;H110700:Арахис жареный солёный;S311000:Леденец;S320000:Карамель с начинкой;S330000:Жевательная конфета;S332000:Сливочная тянучка;S341000:Леденец без сахара;S342000:Мармелад без сахара;S410000:Лакрица;S372000:Маршмеллоу;S582200:Шококус (суфле в шоколаде);S610000:Шоколадная конфета;S539900:Молочный шоколад;S560000:Тёмный шоколад;S580000:Белый шоколад;S464000:Драже в шоколаде;S420000:Марципан;S640000:Ромовый шарик;S465000:Миндаль в сахаре;S680000:Конфеты «ледяной шоколад»;S830000:Батончик мюсли;S241000:Мороженое ванильное;S120000:Мёд;S132000:Варенье, джем;S145000:Шоколадно-ореховая паста;S111000:Сахар;R114000:Соль йодированная;R141100:Кетчуп;N110000:Вода из-под крана;N120000:Минеральная вода;N410100:Кофе;N630000:Чай чёрный;N610100:Чай зелёный;N720100:Травяной чай;F603600:Апельсиновый сок;N330000:Кола;P163000:Пиво светлое;P163100:Пиво безалкогольное;P2A3000:Красное вино сухое';
