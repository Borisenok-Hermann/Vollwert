/* Vitamika. Copyright (c) 2026 Dennis Hermann. Alle Rechte vorbehalten. Kopieren, Verändern und Weiterverbreiten nur mit schriftlicher Erlaubnis, siehe LICENSE. */
'use strict';
/* Fachwissen der App: Nährstoffe, Blutwerte, Schnellauswahl. Quellen stehen in QUELLEN. */

// Auswahl nach Profil: m = Mann, w = Frau; schwanger 1–3 = Trimester; still = stillend
const nachProfil = (m, w, t1, t2, t3, st) => p =>
  p.still ? st ?? w : p.schwanger ? [t1, t2, t3][p.schwanger - 1] ?? w : p.sex === 'w' ? w : m;

// grp: f = fettlöslich, w = wasserlöslich, m = Mineralstoff, s = Sonstiges
const NAEHR = {
  va: {n: "Vitamin A", k: 'A', e: 'µg', grp: 'f', ref: nachProfil(850, 700, 800, 800, 800, 1300), ul: {feld: 'ret', max: 3000, txt: "retinol from animal foods and supplements"},
    w: "Night vision, skin, mucous membranes, immune defence.", t: "Carrots, spinach and kale provide the precursor beta-carotene. A little fat improves absorption. During pregnancy no liver and no retinol supplements without medical advice."},
  vd: {n: "Vitamin D", k: 'D', e: 'µg', grp: 'f', ref: () => 20, ul: {feld: 'vd', max: 100, txt: "from all sources"}, blut: ['vitd', 'ca'],
    w: "Bones, muscles, immune defence.", t: "Most of it forms in the skin with sunlight; food covers only 10 to 20%. The reference value of 20 µg applies to people without sunlight. The blood test 25-OH vitamin D shows whether you need a supplement."},
  ve: {n: "Vitamin E", k: 'E', e: 'mg', grp: 'f', ref: nachProfil(8, 8, 8, 8, 8, 13), ul: {feld: 've', max: 300, txt: "from all sources"},
    w: "Protects cells from oxidation.", t: "Plant oils, nuts and seeds are the best sources. One tablespoon of rapeseed oil a day already helps a lot."},
  vk: {n: "Vitamin K", k: 'K', e: 'µg', grp: 'f', ref: p => p.sex === 'w' ? (p.alter > 50 ? 65 : 60) : (p.alter > 50 ? 80 : 70),
    w: "Blood clotting and bones.", t: "Green leafy vegetables and cabbage. If you take warfarin, Marcumar or a similar medicine, eat vitamin K evenly and discuss changes with your doctor."},
  b1: {n: "Vitamin B1", k: 'B1', e: 'mg', grp: 'w', ref: nachProfil(1.2, 1, 1, 1.2, 1.3, 1.3), w: "Energy from carbohydrates, nerves.", t: "Whole grains, pulses, pork and oats. A lot of cooking water washes it out."},
  b2: {n: "Vitamin B2", k: 'B2', e: 'mg', grp: 'w', ref: nachProfil(1.4, 1.1, 1.1, 1.3, 1.4, 1.4), w: "Energy metabolism, skin, eyes.", t: "Dairy products, eggs, mushrooms and almonds."},
  b3: {n: "Niacin (B3)", k: 'B3', e: 'mg', grp: 'w', ref: nachProfil(15, 12, 12, 14, 16, 16), w: "Energy metabolism, skin, nerves.", t: "Meat, fish, peanuts and mushrooms. The body makes part of it from protein; that is included here."},
  b5: {n: "Pantothenic acid (B5)", k: 'B5', e: 'mg', grp: 'w', ref: nachProfil(5, 5, 5, 5, 5, 7), w: "Building and breaking down fat, carbohydrates and protein.", t: "Found in almost everything: eggs, mushrooms, whole grains, pulses."},
  b6: {n: "Vitamin B6", k: 'B6', e: 'mg', grp: 'w', ref: nachProfil(1.6, 1.4, 1.5, 1.8, 1.8, 1.6), ul: {feld: 'b6', max: 12, txt: "from all sources"}, blut: ['hcy'], w: "Protein metabolism, nerves, blood formation.", t: "Potatoes, bananas, fish, poultry, walnuts. High-dose supplements can damage nerves over time."},
  b7: {n: "Biotin (B7)", k: 'B7', e: 'µg', grp: 'w', ref: nachProfil(40, 40, 40, 40, 40, 45), w: "Skin, hair, metabolism.", t: "Eggs, oats, nuts, mushrooms. High-dose biotin distorts some lab values, for example TSH and troponin."},
  b9: {n: "Folate (B9)", k: 'B9', e: 'µg', grp: 'w', ref: nachProfil(300, 300, 550, 550, 550, 450), ul: {feld: 'fs', max: 1000, txt: "added folic acid only"}, blut: ['folat', 'hcy'], w: "Cell division and blood formation.", t: "Leafy vegetables, pulses, cabbage, oranges; ideally raw or briefly cooked. If you want to have a child, additional folic acid is recommended (400 µg a day)."},
  b12: {n: "Vitamin B12", k: 'B12', e: 'µg', grp: 'w', ref: nachProfil(4, 4, 4.5, 4.5, 4.5, 5.5), blut: ['b12', 'holotc', 'hcy'], w: "Blood formation and nerves.", t: "Found practically only in animal foods: fish, meat, milk, eggs. Vegans need a supplement. Metformin and acid blockers can also lower the level."},
  vc: {n: "Vitamin C", k: 'C', e: 'mg', grp: 'w', ref: p => p.still ? 125 : p.schwanger > 1 ? 105 : p.raucht ? (p.sex === 'w' ? 135 : 155) : p.sex === 'w' ? 95 : 110, blut: ['ferritin'], w: "Immune defence, connective tissue, iron absorption.", t: "Peppers, kiwi, broccoli, citrus fruit. Eaten together with plant iron, it improves iron absorption."},
  k: {n: "Potassium", k: "K⁺", e: 'mg', grp: 'm', ref: nachProfil(4000, 4000, 4000, 4000, 4000, 4400), blut: ['k'], w: "Heart rhythm, muscles, blood pressure.", t: "Potatoes, pulses, bananas, tomatoes, spinach. With kidney disease or certain blood pressure medicines, too much can be dangerous."},
  ca: {n: "Calcium", k: "Ca", e: 'mg', grp: 'm', ref: () => 1000, ul: {feld: 'ca', max: 2500, txt: "from all sources"}, blut: ['ca', 'vitd'], w: "Bones, teeth, muscles.", t: "Dairy products, kale, broccoli, sesame and calcium-rich mineral water (over 150 mg per litre)."},
  mg: {n: "Magnesium", k: "Mg", e: 'mg', grp: 'm', ref: nachProfil(350, 300, 300, 300, 300, 300), ul: {feld: 'S:mg', max: 250, txt: "from supplements only"}, blut: ['mg'], w: "Muscles, nerves, energy metabolism.", t: "Pumpkin seeds, whole grains, pulses, nuts. At most 250 mg a day from supplements; more often causes diarrhoea."},
  p: {n: "Phosphorus", k: "P", e: 'mg', grp: 'm', ref: () => 550, blut: ['phos'], w: "Bones and cell energy.", t: "Deficiency is rare. With kidney disease, phosphorus often has to be limited."},
  fe: {n: "Iron", k: "Fe", e: 'mg', grp: 'm', ref: p => p.schwanger ? 27 : p.still ? 16 : p.sex !== 'w' ? 11 : p.mens === 'ja' ? 16 : p.mens === 'vorbei' ? 14 : 11, ul: {feld: 'fe', max: 40, txt: "safe amount from all sources"}, blut: ['ferritin', 'hb', 'tsat'], w: "Oxygen transport in the blood.", t: "Meat, lentils, oats, pumpkin seeds. Coffee and tea with meals slow absorption. Take iron supplements only after a blood test."},
  zn: {n: "Zinc", k: "Zn", e: 'mg', grp: 'm', ref: nachProfil(14, 8, 9, 11, 11, 13), ul: {feld: 'zn', max: 25, txt: "from all sources"}, blut: ['zink'], w: "Immune defence, skin, wound healing.", t: "Beef, cheese, oats, pumpkin seeds, lentils. Sourdough and soaking improve absorption."},
  jod: {n: "Iodine", k: 'I', e: 'µg', grp: 'm', ref: nachProfil(150, 150, 220, 220, 220, 230), ul: {feld: 'jod', max: 600, txt: "from all sources"}, blut: ['tsh'], w: "Thyroid hormones.", t: "Iodised salt, sea fish, milk, eggs. Enter the iodised salt you cook with too. If you have a thyroid disease, ask your doctor. Dried seaweed can contain extreme amounts of iodine."},
  cu: {n: "Copper", k: "Cu", e: 'mg', grp: 'm', ref: () => 1.25, ul: {feld: 'cu', max: 5, txt: "from all sources"}, w: "Iron metabolism and connective tissue.", t: "Nuts, cocoa, whole grains, pulses. The reference value is the middle of the range from 1.0 to 1.5 mg."},
  mn: {n: "Manganese", k: "Mn", e: 'mg', grp: 'm', ref: () => 3.5, ul: {feld: 'mn', max: 8, txt: "safe amount from all sources"}, w: "Cartilage, bones, cell protection.", t: "Oats, whole grains, nuts, tea. The reference value is the middle of the range from 2 to 5 mg."},
  bal: {n: "Fibre", k: "Fib", e: 'g', grp: 's', ref: () => 30, blut: ['ldl', 'hba1c'], w: "Gut, feeling full, blood sugar, cholesterol.", t: "Whole grains, pulses, vegetables, linseed. Increase slowly and drink enough."},
  epadha: {n: "Omega-3 (EPA and DHA)", k: 'Ω3', e: 'g', grp: 's', ref: () => .25, blut: ['tg'], w: "Heart, brain, eyes.", t: "Salmon, herring, mackerel; one or two fish meals a week are enough. Without fish there is algae oil. Linseed oil and walnuts provide the precursor ALA."}
};
const RAD = Object.keys(NAEHR);
const GRUPPEN = [['f', "Fat-soluble vitamins"], ['w', "Water-soluble vitamins"], ['m', "Minerals"], ['s', "Fibre and omega-3"]];

/* Tagesbedarf anderer Länder: [Mann, Frau, schwanger, stillend]; Eisen: [Mann, Frau mit Blutung, Frau ohne, schwanger, stillend].
   mj = Menge je Megajoule Energie. Fehlt ein Wert, gilt der deutsche. nur = nur im Vergleich, weil nicht alle Werte vorliegen. */
const MJ = v => ({mj: v});
const LAND = {
  de: {n: "Germany and Austria", q: "DGE and ÖGE"},
  fr: {n: "France", q: 'ANSES 2021', url: 'https://www.anses.fr/en/article/dietary-reference-values-vitamins-and-minerals', w: {va: [750, 650, 700, 1300], vd: [15, 15, 15, 15], ve: [10, 9, 9, 9], vk: [79, 79, 79, 79], b1: [MJ(.1), MJ(.1), MJ(.1), MJ(.1)], b2: [1.6, 1.6, 1.9, 2], b3: [MJ(1.6), MJ(1.6), MJ(1.6), MJ(1.6)], b5: [6, 5, 5, 7], b6: [1.7, 1.6, 1.8, 1.7], b7: [40, 40, 40, 45], b9: [330, 330, 600, 500], b12: [4, 4, 4.5, 5], vc: [110, 110, 120, 170], k: [3500, 3500, 3500, 4000], ca: [950, 950, 950, 950], mg: [380, 300, 300, 300], p: [550, 550, 550, 550], fe: [11, 16, 11, 16, 16], zn: [11.7, 9.3, 10.9, 12.2], jod: [150, 150, 200, 200], cu: [1.9, 1.5, 1.7, 1.7]}},
  uk: {n: "United Kingdom", q: 'Public Health England 2016', url: 'https://assets.publishing.service.gov.uk/government/uploads/system/uploads/attachment_data/file/618167/government_dietary_recommendations.pdf', w: {va: [700, 600], vd: [10, 10, 10, 10], b1: [1, .8], b2: [1.3, 1.1], b3: [16.5, 13.2], b6: [1.4, 1.2], b9: [200, 200], b12: [1.5, 1.5], vc: [40, 40], k: [3500, 3500], ca: [700, 700], mg: [300, 270], p: [550, 550], fe: [8.7, 14.8, 8.7], zn: [9.5, 7], jod: [140, 140], cu: [1.2, 1.2], bal: [30, 30]}},
  nord: {n: "Nordic and Baltic countries", q: 'Nordic Nutrition Recommendations 2023', url: 'https://pub.norden.org/nord2023-003/', w: {va: [800, 700], vd: [10, 10], ve: [11, 10], vk: [75, 65], b1: [1.1, .9], b2: [1.6, 1.6], b3: [18, 14], b5: [5, 5], b6: [1.8, 1.6], b7: [40, 40], b9: [330, 330], b12: [4, 4], vc: [110, 95], k: [3500, 3500], ca: [950, 950], mg: [350, 300], p: [520, 520], fe: [9, 15, 8], zn: [12.7, 9.7], jod: [150, 150], cu: [.9, .9], mn: [3, 3]}},
  us: {n: "USA and Canada", q: 'National Academies', url: 'https://www.nationalacademies.org/cdn/materials/9fb9fae8-82dc-4e60-8521-30dd740d1b5e', w: {va: [900, 700, 770, 1300], vd: [15, 15, 15, 15], ve: [15, 15, 15, 19], vk: [120, 90, 90, 90], b1: [1.2, 1.1, 1.4, 1.4], b2: [1.3, 1.1, 1.4, 1.6], b3: [16, 14, 18, 17], b5: [5, 5, 6, 7], b6: [1.3, 1.3, 1.9, 2], b7: [30, 30, 30, 35], b9: [400, 400, 600, 500], b12: [2.4, 2.4, 2.6, 2.8], vc: [90, 75, 85, 120], k: [3400, 2600, 2900, 2800], ca: [1000, 1000, 1000, 1000], mg: [420, 320, 360, 310], p: [700, 700, 700, 700], fe: [8, 18, 8, 27, 9], zn: [11, 8, 11, 12], jod: [150, 150, 220, 290], cu: [.9, .9, 1, 1.3], mn: [2.3, 1.8, 2, 2.6]},
    alt: (k, p) => p.schwanger || p.still ? null : k === 'vd' && p.alter > 70 ? 20 : k === 'b6' && p.alter > 50 ? (p.sex === 'w' ? 1.5 : 1.7) : k === 'ca' && (p.alter > 70 || (p.sex === 'w' && p.alter > 50)) ? 1200 : null},
  au: {n: "Australia and New Zealand", q: 'NHMRC', url: 'https://www.nhmrc.gov.au/sites/default/files/images/Nutrient-reference-aus-nz-executive-summary.pdf', w: {va: [900, 700, 800, 1100], vd: [5, 5, 5, 5], ve: [10, 7, 7, 11], vk: [70, 60, 60, 60], b1: [1.2, 1.1, 1.4, 1.4], b2: [1.3, 1.1, 1.4, 1.6], b3: [16, 14, 18, 17], b5: [6, 4, 5, 6], b6: [1.3, 1.3, 1.9, 2], b7: [30, 25, 30, 35], b9: [400, 400, 600, 500], b12: [2.4, 2.4, 2.6, 2.8], vc: [45, 45, 60, 85], k: [3800, 2800, 2800, 3200], ca: [1000, 1000, 1000, 1000], mg: [420, 320, 360, 320], p: [1000, 1000, 1000, 1000], fe: [8, 18, 8, 27, 9], zn: [14, 8, 11, 12], jod: [150, 150, 220, 270], cu: [1.7, 1.2, 1.3, 1.5], mn: [5.5, 5, 5, 5], bal: [30, 25, 28, 30], epadha: [.16, .09, .115, .145]}},
  jp: {n: "Japan", q: "Ministry of Health, 2020 edition", url: 'https://www.mhlw.go.jp/content/001151422.pdf', w: {va: [900, 700, 780, 1150], vd: [8.5, 8.5, 8.5, 8.5], ve: [6, 5.5, 6.5, 7], vk: [150, 150, 150, 150], b1: [1.4, 1.1, 1.3, 1.3], b2: [1.6, 1.2, 1.5, 1.8], b3: [15, 12, 12, 15], b5: [5, 5, 5, 6], b6: [1.4, 1.1, 1.3, 1.4], b7: [50, 50, 50, 50], b9: [240, 240, 480, 340], b12: [2.4, 2.4, 2.8, 3.2], vc: [100, 100, 110, 145], k: [2500, 2000, 2000, 2200], ca: [750, 650, 650, 650], mg: [370, 290, 330, 290], p: [1000, 800, 800, 800], fe: [7.5, 10.5, 6.5, 16, 9], zn: [11, 8, 10, 12], jod: [130, 130, 240, 270], cu: [.9, .7, .8, 1.3], mn: [4, 3.5, 3.5, 3.5], bal: [21, 18, 18, 18]}},
  ind: {n: "India", q: 'ICMR-NIN 2020', url: 'https://www.nin.res.in/rdabook/brief_note.pdf', w: {va: [1000, 840, 900, 950], vd: [15, 15, 15, 15], b1: [1.4, 1.4, 2, 2.1], b2: [2, 1.9, 2.7, 3], b3: [14, 11, 13, 16], b6: [1.9, 1.9, 2.3, 2.16], b9: [300, 220, 570, 330], b12: [2.2, 2.2, 2.45, 3.2], vc: [80, 65, 80, 115], k: [3500, 3500], ca: [1000, 1000, 1000, 1200], mg: [440, 370, 440, 400], p: [1000, 1000], fe: [19, 29, 19, 27, 23], zn: [17, 13.2, 14.5, 14.1], jod: [140, 140, 220, 280], bal: [30, 25]}},
  eu: {n: "European Union", q: 'EFSA 2017', nur: true, url: 'https://www.efsa.europa.eu/sites/default/files/2017_09_DRVs_summary_report.pdf', w: {b3: [MJ(1.6), MJ(1.6), MJ(1.6), MJ(1.6)], b7: [40, 40, 40, 45], b9: [330, 330, 600, 500], b12: [4, 4, 4.5, 5], k: [3500, 3500, 3500, 4000], ca: [950, 950, 950, 950], mg: [350, 300, 300, 300], p: [550, 550, 550, 550], fe: [11, 16, 11, 16, 16], jod: [150, 150, 200, 200], cu: [1.6, 1.3, 1.5, 1.5], mn: [3, 3, 3, 3], bal: [25, 25, 25, 25], epadha: [.25, .25]}}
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
  ["Iron and blood count", [
    {id: 'hb', n: "Haemoglobin (Hb)", e: 'g/dl', m: [13, 17], w: [12, 16], akut: [8, 20], alt: {'mmol/l': x(1.611), 'g/l': x(.1)}, naehr: ['fe', 'b12', 'b9'], w1: "Red blood pigment, carries oxygen.", t: "Too little means anaemia. The most common cause is iron deficiency; B12 or folate deficiency and blood loss are also possible. A doctor should find the cause."},
    {id: 'ferritin', n: "Ferritin", e: 'µg/l', m: [30, 300], w: [15, 200], grau: {w: [15, 30]}, alt: {'ng/ml': x(1)}, naehr: ['fe', 'vc'], w1: "Iron store.", t: "Falls long before Hb does. Inflammation raises ferritin and can hide a deficiency, so the CRP value belongs with it."},
    {id: 'eisen', n: "Serum iron", e: 'µg/dl', m: [55, 156], w: [33, 145], alt: {'µmol/l': x(5.585)}, naehr: ['fe'], w1: "Snapshot of iron in the blood.", t: "Varies a lot during the day. On its own it says little; ferritin tells you more."},
    {id: 'tsat', n: "Transferrin saturation", e: '%', m: [15, 45], w: [15, 45], naehr: ['fe'], w1: "How well the iron transporters are loaded.", t: "Low with iron deficiency. Permanently high values can point to an iron storage disease."},
    {id: 'ery', n: "Red blood cells", e: 'Mio/µl', m: [4.3, 5.6], w: [4, 5.4], alt: {'/pl': x(1), 'T/l': x(1)}, naehr: ['fe', 'b12', 'b9'], w1: "Red blood cells carry oxygen.", t: "Judge together with Hb and MCV."},
    {id: 'hkt', n: "Haematocrit", e: '%', m: [42, 50], w: [38, 44], alt: {'l/l': x(100)}, naehr: [], w1: "Share of cells in the blood.", t: "Rises with lack of fluid, falls with anaemia."},
    {id: 'mcv', n: 'MCV', e: 'fl', m: [80, 96], w: [80, 96], naehr: ['fe', 'b12', 'b9'], w1: "Size of the red blood cells.", t: "Small points more to iron deficiency, large more to B12 or folate deficiency or alcohol."},
    {id: 'leuko', n: "White blood cells", e: 'Tsd/µl', m: [3.8, 10.5], w: [3.8, 10.5], akut: [1, 30], alt: {'/nl': x(1), 'G/l': x(1), '/µl': x(.001)}, naehr: [], w1: "White blood cells, immune defence.", t: "Often rises with infections, smoking or stress."},
    {id: 'thrombo', n: "Platelets", e: 'Tsd/µl', m: [140, 345], w: [140, 345], akut: [50, 1000], alt: {'/nl': x(1), 'G/l': x(1), '/µl': x(.001)}, naehr: [], w1: "Blood platelets, clotting.", t: "Have deviations checked by a doctor."}]],
  ["Vitamins and trace elements", [
    {id: 'vitd', n: "25-OH vitamin D", e: 'ng/ml', m: [20, 50], w: [20, 50], grau: [12, 20], alt: {'nmol/l': x(.4), 'µg/l': x(1)}, naehr: ['vd', 'ca'], w1: "Vitamin D store.", t: "Below 12 ng/ml counts as deficient, 12 to 20 as low, from 20 as sufficient, from 50 as possibly too much (classification by RKI). The value falls in winter."},
    {id: 'b12', n: "Vitamin B12 total", e: 'pg/ml', m: [200, 1000], w: [200, 1000], grau: [200, 400], alt: {'ng/l': x(1), 'pmol/l': x(1.355)}, naehr: ['b12'], w1: "B12 in the blood, including inactive forms.", t: "Between 200 and 400 a deficiency cannot be ruled out. The holotranscobalamin test helps then."},
    {id: 'holotc', n: "Holotranscobalamin", e: 'pmol/l', m: [35, null], w: [35, null], grau: [35, 50], naehr: ['b12'], w1: "Active B12, shows a deficiency earlier.", t: "Below 35 points to a deficiency, 35 to 50 is borderline, above that it is unlikely."},
    {id: 'folat', n: "Serum folate", e: 'ng/ml', m: [3, null], w: [3, null], grau: [3, 6], alt: {'µg/l': x(1), 'nmol/l': x(.4413)}, naehr: ['b9'], w1: "Folate supply over the last few days.", t: "Leafy vegetables and pulses raise the value. With B12 deficiency never take folic acid alone; it can hide the deficiency."},
    {id: 'hcy', n: "Homocysteine", e: 'µmol/l', naehr: ['b12', 'b9', 'b6'], w1: "Rises when B12, folate or B6 are lacking.", t: "Limits differ between labs. Enter the range from your report."},
    {id: 'zink', n: "Serum zinc", e: 'µg/dl', alt: {'µmol/l': x(6.54), 'mg/l': x(100)}, naehr: ['zn'], w1: "Zinc in the blood.", t: "Varies with time of day and inflammation. Enter the range from your report."},
    {id: 'selen', n: "Serum selenium", e: 'µg/l', alt: {'µmol/l': x(78.96)}, naehr: [], w1: "Thyroid and cell protection.", t: "Selenium in food varies a lot with the soil, so the German Nutrient Database gives no values. Sources: fish, meat, eggs, Brazil nuts. Enter the range from your report."}]],
  ["Blood sugar", [
    {id: 'glu', n: "Fasting glucose", e: 'mg/dl', m: [65, 125], w: [65, 125], grau: [100, 126], akut: [50, 250], alt: {'mmol/l': x(18.02)}, naehr: ['bal', 'zucker'], w1: "Blood sugar after at least 8 hours without food.", t: "Below 100 is normal, 100 to 125 a preliminary stage, from 126 diabetes is suspected. A doctor must confirm this."},
    {id: 'hba1c', n: 'HbA1c', e: '%', m: [null, 6.4], w: [null, 6.4], grau: [5.7, 6.5], akut: [null, 10], alt: {'mmol/mol': v => v * .0915 + 2.15}, naehr: ['bal', 'zucker'], w1: "Long-term sugar over the last two to three months.", t: "Below 5.7% is normal, 5.7 to 6.4% a preliminary stage, from 6.5% diabetes is suspected. Exercise, fibre and fewer sweet drinks help."}]],
  ["Blood lipids", [
    {id: 'ldl', n: "LDL cholesterol", e: 'mg/dl', m: [null, 160], w: [null, 160], grau: [100, 160.01], alt: {'mmol/l': x(38.67)}, naehr: ['sfa', 'bal'], w1: "Builds up in blood vessels.", t: "The target depends on your risk: after a heart attack or with diabetes it is well below 100. Less saturated fat, more oats, pulses and rapeseed oil lower LDL."},
    {id: 'chol', n: "Total cholesterol", e: 'mg/dl', m: [null, 200], w: [null, 200], alt: {'mmol/l': x(38.67)}, naehr: ['sfa', 'bal'], w1: "Sum of all types of cholesterol.", t: "Says little on its own. LDL, HDL and triglycerides tell you more."},
    {id: 'hdl', n: "HDL cholesterol", e: 'mg/dl', m: [35, null], w: [45, null], alt: {'mmol/l': x(38.67)}, naehr: [], w1: "Carries cholesterol to the liver.", t: "Exercise and not smoking raise HDL a little."},
    {id: 'tg', n: "Triglycerides", e: 'mg/dl', m: [null, 150], w: [null, 150], akut: [null, 1000], alt: {'mmol/l': x(88.57)}, naehr: ['zucker', 'alk', 'epadha'], w1: "Dietary fats in the blood.", t: "Rise with sugar, alcohol and excess weight, and if you ate before the blood test."},
    {id: 'lpa', n: "Lipoprotein (a)", e: 'mg/l', m: [null, 300], w: [null, 300], alt: {'mg/dl': x(10)}, naehr: [], w1: "Inherited risk factor.", t: "Food hardly changes it. One measurement in a lifetime is usually enough."}]],
  ["Liver", [
    {id: 'ggt', n: "Gamma-GT", e: 'U/l', m: [null, 60], w: [null, 40], naehr: ['alk'], w1: "Liver and bile ducts.", t: "Reacts sensitively to alcohol, medicines and fatty liver."},
    {id: 'gpt', n: "GPT (ALT)", e: 'U/l', m: [null, 50], w: [null, 35], akut: [null, 500], naehr: ['alk', 'zucker'], w1: "Liver cells.", t: "Often raised with fatty liver. Medicines and hard exercise are also possible causes."},
    {id: 'got', n: "GOT (AST)", e: 'U/l', m: [null, 50], w: [null, 35], akut: [null, 500], naehr: ['alk'], w1: "Liver and muscles.", t: "Also rises after intense training."},
    {id: 'ap', n: "Alkaline phosphatase", e: 'U/l', m: [40, 130], w: [35, 105], naehr: [], w1: "Bile ducts and bones.", t: "Higher during pregnancy."},
    {id: 'bili', n: "Total bilirubin", e: 'mg/dl', m: [.1, 1.2], w: [.1, 1.2], akut: [null, 5], alt: {'µmol/l': x(.0585)}, naehr: [], w1: "Breakdown product of the blood pigment.", t: "It is often slightly raised with harmless Gilbert’s syndrome, especially after fasting."}]],
  ["Kidneys and uric acid", [
    {id: 'krea', n: "Creatinine", e: 'mg/dl', m: [.67, 1.17], w: [.51, .95], akut: [null, 3], alt: {'µmol/l': x(.01131)}, naehr: ['ew'], w1: "How well the kidneys filter.", t: "Depends on muscle mass. Creatine powder and a lot of meat raise the value."},
    {id: 'gfr', n: "eGFR", e: 'ml/min', m: [60, null], w: [60, null], grau: [60, 90], akut: [15, null], naehr: ['ew', 'salz'], w1: "Estimated filtration rate of the kidneys.", t: "From 90 is normal, 60 to 89 is common in older age. Below 60 for more than three months points to kidney disease."},
    {id: 'hst', n: "Urea", e: 'mg/dl', m: [17, 43], w: [17, 43], akut: [null, 200], alt: {'mmol/l': x(6.006)}, naehr: ['ew', 'wasser'], w1: "End product of protein breakdown.", t: "Rises with a lot of protein and little fluid."},
    {id: 'hs', n: "Uric acid", e: 'mg/dl', m: [3, 7], w: [2.5, 6], alt: {'µmol/l': x(.01681)}, naehr: ['alk', 'zucker'], w1: "Too much can cause gout.", t: "Offal, a lot of meat, beer and fructose in drinks raise the value."}]],
  ["Electrolytes", [
    {id: 'na', n: "Sodium", e: 'mmol/l', m: [135, 145], w: [135, 145], akut: [125, 155], naehr: ['salz', 'wasser'], w1: "Water balance.", t: "Mostly shows water balance, not how salty you eat."},
    {id: 'k', n: "Potassium", e: 'mmol/l', m: [3.6, 4.8], w: [3.6, 4.8], akut: [3, 6], naehr: ['k'], w1: "Heart and muscles.", t: "Many blood pressure tablets and diuretics shift the value. It is also often raised by difficult blood taking."},
    {id: 'ca', n: "Calcium", e: 'mg/dl', m: [8.8, 10.4], w: [8.8, 10.4], akut: [7, 13], alt: {'mmol/l': x(4.008)}, naehr: ['ca', 'vd'], w1: "Tightly regulated by the body.", t: "Does not tell you whether you eat enough calcium, because the body otherwise takes it from the bones."},
    {id: 'mg', n: "Magnesium", e: 'mg/dl', m: [1.7, 2.7], w: [1.7, 2.7], akut: [1, 5], alt: {'mmol/l': x(2.431)}, naehr: ['mg'], w1: "Muscles and nerves.", t: "Only about 1% of magnesium is in the blood. A normal value does not fully rule out a deficiency."},
    {id: 'phos', n: "Phosphate", e: 'mg/dl', m: [2.6, 4.5], w: [2.6, 4.5], akut: [1, 9], alt: {'mmol/l': x(3.097)}, naehr: ['p'], w1: "Bones and kidneys.", t: "Raised mainly with weak kidneys."}]],
  ["Thyroid, inflammation, protein", [
    {id: 'tsh', n: "TSH", e: 'mU/l', m: [.4, 4], w: [.4, 4], akut: [null, 50], alt: {'µU/ml': x(1), 'µIU/ml': x(1), 'mIU/l': x(1)}, naehr: ['jod'], w1: "Control hormone of the thyroid.", t: "High points more to an underactive, low to an overactive thyroid. High-dose biotin distorts the test."},
    {id: 'ft4', n: "fT4", e: 'ng/dl', m: [.93, 1.7], w: [.93, 1.7], alt: {'pmol/l': x(.0777)}, naehr: ['jod'], w1: "Free thyroid hormone.", t: "Judge together with TSH."},
    {id: 'ft3', n: "fT3", e: 'pg/ml', m: [2, 4.4], w: [2, 4.4], alt: {'pmol/l': x(.651)}, naehr: ['jod'], w1: "Active thyroid hormone.", t: "Judge together with TSH."},
    {id: 'crp', n: "CRP", e: 'mg/l', m: [null, 5], w: [null, 5], akut: [null, 100], alt: {'mg/dl': x(10)}, naehr: [], w1: "Inflammation marker.", t: "Rises quickly with infections. Ferritin and zinc are then hard to judge too."},
    {id: 'alb', n: "Albumin", e: 'g/dl', m: [3.5, 5.3], w: [3.5, 5.3], akut: [2, null], alt: {'g/l': x(.1)}, naehr: ['ew'], w1: "Most important blood protein.", t: "Low with liver or kidney disease, inflammation or malnutrition."}]]
];
const MARKER = Object.fromEntries(BLUT.flatMap(g => g[1]).map(b => [b.id, b]));

// Gängige Lebensmittel: Code | kurzer Name | Gramm je Portion | Portionsname
const BEKANNT = `F110100|Apple|150|1 piece
F503100|Banana|120|1 piece
F603100|Orange|150|1 piece
F606100|Mandarin|60|1 piece
F514100|Kiwi|70|1 piece
F301100|Strawberries|150|1 bowl
F304100|Blueberries|125|1 bowl
F302100|Raspberries|125|1 bowl
F323100|Blackcurrants|125|1 bowl
F310100|Grapes|125|1 handful
F130100|Pear|150|1 piece
F516100|Mango|150|½ piece
F501100|Pineapple|125|2 slices
F535100|Watermelon|200|1 piece
F502100|Avocado|80|½ piece
F504400|Dates, dried|30|4 pieces
F220400|Prunes|30|4 pieces
G561100|Tomato|80|1 piece
G520100|Cucumber|100|¼ piece
G543100|Red pepper|150|1 piece
G541100|Green pepper|150|1 piece
G620100|Carrot, raw|80|1 piece
G620132|Carrots, boiled|150|1 serving
G312132|Broccoli, boiled|200|1 serving
G311132|Cauliflower, boiled|200|1 serving
G332132|Brussels sprouts, boiled|200|1 serving
G322132|Kale, boiled|200|1 serving
G210132|Spinach, boiled|200|1 serving
G211100|Spinach, raw|50|1 handful
G104100|Lamb’s lettuce|50|1 serving
G105100|Lettuce|50|1 serving
G130100|Rocket (arugula)|30|1 handful
G342100|White cabbage, raw|150|1 serving
G345902|Sauerkraut|150|1 serving
G613132|Beetroot, boiled|150|1 serving
G582152|Courgette, steamed|200|1 serving
G710132|Green beans, boiled|200|1 serving
G760132|Peas, boiled|150|1 serving
G480100|Onion|40|½ piece
G250100|Parsley|5|1 tbsp
K701152|Mushrooms, steamed|150|1 serving
K120134|Potatoes boiled in their skins|250|3 pieces
K110132|Potatoes, boiled|250|3 pieces
K420132|Sweet potato, boiled|200|1 piece
X654042|French fries|150|1 serving
G770432|Chickpeas, boiled|150|1 serving
H742132|Kidney beans, boiled|150|1 serving
X572153|Lentil stew|250|1 serving
H960000|Hummus|40|2 tbsp
H861000|Tofu|125|1 serving
H841100|Soy drink|200|1 glass
C660000|Oat drink|200|1 glass
B101000|Wholemeal bread|50|1 slice
B121000|Wholemeal rye bread|50|1 slice
B271000|Mixed rye bread|45|1 slice
B511000|White bread roll|60|1 piece
B723100|Pretzel bread|80|1 piece
D771600|Croissant|70|1 piece
C133000|Oats|50|5 tbsp
C512300|Muesli without sugar|60|1 serving
C515400|Cornflakes|30|1 serving
X820162|Rice, boiled|180|1 serving
C351032|Brown rice, boiled|180|1 serving
E401032|Pasta, boiled|200|1 serving
E500032|Wholemeal pasta, boiled|200|1 serving
C320032|Buckwheat, boiled|180|1 serving
C334032|Millet, boiled|180|1 serving
C118032|Quinoa, boiled|180|1 serving
C119132|Bulgur, boiled|180|1 serving
M111300|Whole milk 3.5%|200|1 glass
M111200|Milk 1.5%|200|1 glass
M141300|Plain yoghurt 3.5%|150|1 pot
Zgrjog10|Greek yoghurt, 10% fat|150|1 pot
Zelinashonig|Elinas Greek yoghurt with honey|150|1 pot
M710100|Skyr|150|1 serving
M713100|Low-fat quark|150|1 serving
M711300|Cottage cheese|100|½ pot
M130200|Kefir, low fat|200|1 glass
M150000|Buttermilk|200|1 glass
M172500|Sour cream|30|1 tbsp
M402600|Gouda|30|1 slice
M304600|Emmental|30|1 slice
M032100|Mozzarella|60|½ ball
M012200|Feta|50|1 serving
M306400|Parmesan|15|1 tbsp
E111132|Egg, boiled|55|1 piece
Y720163|Scrambled eggs|120|2 eggs
Q611000|Butter|10|1 serving
Q180000|Rapeseed oil|10|1 tbsp
Q120000|Olive oil|10|1 tbsp
Q160000|Linseed oil|10|1 tbsp
Q320000|Sunflower oil|10|1 tbsp
H120100|Walnuts|25|1 handful
H210100|Almonds|25|1 handful
H130100|Hazelnuts|25|1 handful
H170100|Cashews|25|1 handful
H110600|Peanuts|25|1 handful
H310100|Pumpkin seeds|20|2 tbsp
H430100|Sunflower seeds|20|2 tbsp
H420100|Sesame|10|1 tbsp
H410400|Linseed, crushed|15|1 tbsp
H480100|Chia seeds|15|1 tbsp
V416172|Chicken breast, grilled|125|1 serving
V486172|Turkey breast, grilled|125|1 serving
U010142|Minced beef, fried|125|1 serving
U131172|Beef steak, grilled|150|1 serving
U541172|Pork escalope, grilled|125|1 serving
Y1A1000|Beef goulash|300|1 serving
Y036122|Meatball patty|100|1 piece
Y021312|Bratwurst|120|1 piece
V531182|Beef liver, fried|125|1 serving
W140000|Salami|20|3 slices
W424000|Cooked ham|30|1 slice
W327000|Liver sausage|25|1 tbsp
T410082|Salmon, fried|125|1 fillet
T410600|Smoked salmon|50|2 slices
T102132|Herring, cooked|125|1 serving
T107600|Mackerel, smoked|100|1 serving
T207152|Saithe, steamed|150|1 fillet
T121172|Tuna, grilled|125|1 serving
T792132|Mussels, boiled|100|1 serving
X912033|Pizza Margherita|350|1 piece
Y921062|Doner kebab|350|1 piece
Y943032|Currywurst|200|1 serving
X730033|Lasagne|350|1 serving
X469033|Borscht|350|1 plate
Y038213|Bolognese sauce|150|1 serving
S500000|Chocolate|20|4 squares
S361000|Fruit gums|25|10 pieces
K280100|Potato crisps|30|1 handful
F850100|Banana chips|25|1 handful
G995000|Nori sheets, roasted|3|1 leaf
X9A3050|Breadsticks|15|3 sticks
C532700|Rice cakes|15|2 pieces
K290100|Potato crisps, reduced fat|30|1 handful
C546000|Tortilla chips (nachos)|30|1 handful
D041000|Peanut puffs|30|1 handful
D064000|Pretzel sticks|20|10 sticks
C518000|Popcorn, salted|20|1 small bowl
C519000|Popcorn, sweet|20|1 small bowl
D050000|Crackers|20|5 pieces
H110700|Peanuts, roasted and salted|25|1 handful
S311000|Hard candy|5|1 sweet
S320000|Filled candy|6|1 sweet
S330000|Chewy candy|5|1 sweet
S332000|Cream toffee|5|1 sweet
S341000|Candy, sugar-free|3|1 sweet
S342000|Fruit gums, sugar-free|25|10 pieces
S410000|Liquorice|20|1 handful
S372000|Marshmallow|7|1 piece
S582200|Chocolate marshmallow kiss|25|1 piece
S610000|Praline|12.5|1 piece
S539900|Milk chocolate|20|4 squares
S560000|Dark chocolate|20|4 squares
S580000|White chocolate|20|4 squares
S464000|Chocolate beans|20|1 handful
S420000|Marzipan|20|1 piece
S640000|Rum ball|20|1 piece
S465000|Candied almonds|25|1 handful
S680000|Ice chocolates|10|1 piece
S830000|Muesli bar|25|1 bar
S241000|Vanilla ice cream|75|1 ball
S120000|Honey|20|1 tbsp
S132000|Jam|20|1 tbsp
S145000|Hazelnut spread|20|1 tbsp
S111000|Sugar|5|1 tsp
R114000|Iodised salt|1|1 pinch
R141100|Ketchup|20|1 tbsp
N110000|Tap water|250|1 glass
N120000|Mineral water|250|1 glass
N410100|Coffee|150|1 cup
N630000|Black tea|200|1 cup
N610100|Green tea|200|1 cup
N720100|Herbal tea|200|1 cup
F603600|Orange juice|200|1 glass
N330000|Cola|330|1 can
P163000|Pilsner beer|500|1 bottle
P163100|Pilsner, alcohol-free|500|1 bottle
P2A3000|Red wine, dry|200|1 glass`.split('\n').map(z => { const [c, n, g, p] = z.split('|'); return {c, n, g: +g, p}; });

const NASCH = ['K280100','S361000','S500000','K290100','C546000','D041000','D064000','C518000','C519000','D050000','H110700','S311000','S320000','S330000','S332000','S341000','S342000','S410000','S372000','S582200','S610000','S539900','S560000','S580000','S464000','S420000','S640000','S465000','S680000','S830000'];
const AUCH = {halva: 'chalwa', helva: 'chalwa', semki: 'semetschki', gummibarchen: 'fruchtgummi', schokokusse: 'schokokuss', negerkuss: 'schokokuss', bonbons: 'bonbon', pralinen: 'praline', salzstange: 'salzstangen', sussigkeiten: 'sussigkeit', huttenkase: 'korniger frischkase', brokkoli: 'broccoli', nudeln: 'teigwaren', nudel: 'teigwaren', spaghetti: 'teigwaren', pasta: 'teigwaren', mohre: 'karotte', mohren: 'karotte', semmel: 'brotchen', topfen: 'quark', tworog: 'quark', smetana: 'saure sahne', gretschka: 'buchweizen', bulette: 'frikadelle', apfelsine: 'orange', eier: 'ei', schinken: 'schinken', hackfleisch: 'hack', putenbrust: 'pute brust', hahnchenbrust: 'hahnchen brust', leitungswasser: 'trinkwasser', chips: 'chips', porree: 'lauch', kartoffelbrei: 'kartoffelpuree', schnitzel: 'schnitzel'};

// Präparate-Vorlagen: Mengen je Tagesdosis
const PRAEP = [
  {name: "Vitamin D 20 µg (800 IU)", w: {vd: 20}}, {name: "Vitamin B12", w: {b12: 25}}, {name: "Magnesium", w: {mg: 250}},
  {name: "Folic acid 400 µg", w: {fs: 400}}, {name: "Iodine 100 µg", w: {jod: 100}}, {name: "Zinc", w: {zn: 5}},
  {name: "Omega-3 (fish or algae oil)", w: {epadha: .25}}, {name: "Vitamin C", w: {vc: 100}}];

const QUELLEN = [
  ["Encyclopedia: own texts, facts on deficiency and overdose checked with the MSD Manual, vitamins (German)", 'https://www.msdmanuals.com/de/profi/ern%C3%A4hrungsbedingte-st%C3%B6rungen/vitaminmangel-abh%C3%A4ngigkeit-und-intoxikation/%C3%BCberblick-%C3%BCber-vitamine'],
  ["Encyclopedia: MSD Manual, trace elements (German)", 'https://www.msdmanuals.com/de/profi/ern%C3%A4hrungsbedingte-st%C3%B6rungen/mineralstoffmangel-und-intoxikation/mineralstoff%C3%BCbersicht'],
  ["Encyclopedia: manganese, Verbraucherzentrale (German)", 'https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/nahrungsergaenzungsmittel-mangan-das-muessen-sie-darueber-wissen-46588'],
  ["Encyclopedia: caffeine, German Federal Institute for Risk Assessment", 'https://www.bfr.bund.de/fragen-und-antworten/thema/fragen-und-antworten-zu-koffein-und-koffeinhaltigen-lebensmitteln-einschliesslich-energy-drinks/'],
  ["Branded sweets, crisps and biscuits: calories and main nutrients from package labels on manufacturers’ pages, online shops and Open Food Facts (ODbL licence). Snacks from Russia, Turkey and other countries partly from online shops, partly calculated from typical ingredients. Missing values, vitamins and minerals come from the most similar food in BLS 4.0. Recipes can change; if in doubt, the package applies.", 'https://de.openfoodfacts.org/'],
  ["Greek yoghurt: 0 and 2% fat from USDA FoodData Central; 10% fat: average of package labels, vitamins and minerals from cream yoghurt in BLS 4.0. Elinas: package labels, vitamins and minerals estimated.", 'https://fdc.nal.usda.gov/'],
  ["Dishes from around the world: Vitamika’s own recipes, nutrition calculated from them with BLS 4.0. Guide values, not measurements.", 'https://www.blsdb.de'],
  ["Foods and nutrition values: Max Rubner-Institut (2025), German Nutrient Database (BLS) 4.0, licence CC BY 4.0. Excerpt, units converted; traces count as 0.", 'https://www.blsdb.de'],
  ["Products by barcode: Open Food Facts, ODbL licence. Volunteers enter the data.", 'https://de.openfoodfacts.org'],
  ["Vitamins, daily needs according to DGE/ÖGE", 'https://www.gesundheit.gv.at/leben/ernaehrung/info/tagesbedarf-vitamine.html'],
  ["Minerals, daily needs according to DGE/ÖGE", 'https://www.gesundheit.gv.at/leben/ernaehrung/info/mineralstoffe-tagesbedarf.html'],
  ["Iodine, DGE reference value 2025", 'https://www.dge.de/wissenschaft/referenzwerte/jod/'],
  ["Vitamin E, DGE reference value 2024", 'https://www.dge.de/wissenschaft/referenzwerte/vitamin-e/'],
  ["Upper limits: European Food Safety Authority (EFSA), August 2025", 'https://www.efsa.europa.eu/sites/default/files/2024-05/ul-summary-report.pdf'],
  ["Lab ranges: ADAC, lab values. Some ranges added from usual lab information", 'https://www.adac.de/gesundheit/gesund-unterwegs/vorsorge/laborwerte/'],
  ["Vitamin D classification by RKI: Verbraucherzentrale", 'https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/vitamin-dversorgung-in-deutschland-80200'],
  ["Vitamin B12 and holotranscobalamin: LADR, October 2025", 'https://www.ladr.de/fileadmin/migrated/_02_pdfs/01_medizin/03_information/ladr-informiert/114320_LADR_Info_232_Vitamin_B12_Mangel_Web.pdf'],
  ["Blood sugar limits: Austrian health portal", 'https://www.gesundheit.gv.at/krankheiten/stoffwechsel/diabetes/diagnose'],
  ...Object.values(LAND).filter(l => l.url).map(l => [`Daily needs ${l.n}: ${l.q}`, l.url]),
  ["Minerals USA and Canada: National Library of Medicine", 'https://www.ncbi.nlm.nih.gov/books/NBK545442/table/appJ_tab3/?report=objectonly']];
/* Obst, Gemüse und Salat roh: Code|Deutsch|Englisch|Russisch|Gramm|Portion (Nummer in ROHP)|o = Obst, g = Gemüse, s = Salat und Kräuter.
   Grüne Bohnen und andere roh giftige Sorten fehlen hier absichtlich. */
const ROHP = ["1 piece", "1 handful", "1 serving", "½ piece", "1 tbsp", "1 clove", "¼ piece", "5 pieces", "1 stalk", "1 bowl", "1 slice", "2 slices"];
const ROH = `F110100|Apple|Apple|Яблоко|150|0|o
F130100|Pear|Pear|Груша|150|0|o
F503100|Banana|Banana|Банан|120|0|o
F603100|Orange|Orange|Апельсин|150|0|o
F607100|Clementine|Clementine|Клементин|60|0|o
F606100|Mandarin|Mandarin|Мандарин|60|0|o
F604100|Grapefruit|Grapefruit|Грейпфрут|150|3|o
F605100|Pampelmuse, Pomelo|Pomelo|Помело|150|2|o
F601100|Zitrone|Lemon|Лимон|60|0|o
F602100|Limette|Lime|Лайм|40|0|o
F613100|Kumquat|Kumquat|Кумкват|50|7|o
F514100|Kiwi|Kiwi|Киви|70|0|o
F501100|Pineapple|Pineapple|Ананас|125|11|o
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
F535100|Watermelon|Watermelon|Арбуз|200|0|o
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
F301100|Strawberries|Strawberries|Клубника|150|9|o
F302100|Raspberries|Raspberries|Малина|125|9|o
F303100|Brombeeren|Blackberries|Ежевика|125|9|o
F304100|Blueberries|Blueberries|Черника, голубика|125|9|o
F305100|Stachelbeeren|Gooseberries|Крыжовник|125|9|o
F321100|Johannisbeeren, rot|Red currants|Красная смородина|125|9|o
F323100|Johannisbeeren, schwarz|Black currants|Чёрная смородина|125|9|o
F401100|Preiselbeeren|Lingonberries|Брусника|50|1|o
F407100|Moosbeeren|Cranberries|Клюква|50|1|o
F405100|Sanddornbeeren|Sea buckthorn|Облепиха|30|1|o
F552100|Physalis|Physalis|Физалис|50|1|o
F331100|Maulbeeren|Mulberries|Шелковица|125|9|o
F310100|Grapes|Grapes|Виноград|125|1|o
F140100|Quitte|Quince|Айва|120|0|o
F502100|Avocado|Avocado|Авокадо|80|3|o
G520100|Cucumber|Cucumber|Огурец|100|6|g
G561100|Tomato|Tomato|Помидор, томат|80|0|g
G543100|Red pepper|Bell pepper, red|Перец сладкий красный|150|0|g
G542100|Paprika, gelb|Bell pepper, yellow|Перец сладкий жёлтый|150|0|g
G541100|Green pepper|Bell pepper, green|Перец сладкий зелёный|150|0|g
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
G321100|China|Chinese cabbage|Пекинская капуста|100|2|g
G324100|Pak Choi|Pak choi|Пак-чой|100|2|g
G480100|Onion|Onion|Лук репчатый|40|3|g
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
G105100|Lettuce|Lettuce|Салат кочанный|50|2|s
G103100|Eisbergsalat|Iceberg lettuce|Салат айсберг|50|2|s
G107100|Romanasalat|Romaine lettuce|Салат романо|50|2|s
G108100|Pflücksalat|Loose-leaf lettuce|Салат листовой|50|2|s
G104100|Lamb’s lettuce|Lamb's lettuce|Салат корн, полевой|50|2|s
G130100|Rocket (arugula)|Rocket|Руккола|30|1|s
G102100|Endivie|Endive|Эндивий|50|2|s
G101100|Chicorée|Chicory|Цикорий салатный|100|0|s
G106100|Radicchio|Radicchio|Радиккьо|50|2|s
G211100|Spinat|Spinach|Шпинат|50|1|s
G230100|Mangold|Chard|Мангольд|50|1|s
G263100|Sauerampfer|Sorrel|Щавель|30|1|s
G250100|Parsley|Parsley|Петрушка|5|4|s
G081100|Schnittlauch|Chives|Шнитт-лук|5|4|s
G280100|Kresse|Cress|Кресс-салат|5|4|s
G492100|Bärlauch|Wild garlic|Черемша|10|1|s`.split('\n').map(z => z.split('|')).map(([c, de, en, ru, g, p, t]) => ({c, de, en, ru, g: +g, p: ROHP[p], t}));
// Russische Namen der bekannten Lebensmittel, damit die Suche sie in jeder Sprache findet
const RUS = 'F504400:Финики сушёные;F220400:Чернослив;G620132:Морковь варёная;G312132:Брокколи варёная;G311132:Цветная капуста варёная;G332132:Брюссельская капуста варёная;G322132:Кудрявая капуста (кале) варёная;G210132:Шпинат варёный;G345902:Квашеная капуста немецкая;G613132:Свёкла варёная;G582152:Кабачок тушёный;G710132:Стручковая фасоль варёная;G760132:Горошек варёный;K701152:Шампиньоны тушёные;K120134:Картофель в мундире;K110132:Картофель варёный;K420132:Батат варёный;X654042:Картофель фри;G770432:Нут варёный;H742132:Красная фасоль варёная;X572153:Чечевица тушёная;H960000:Хумус;H861000:Тофу;H841100:Соевый напиток;C660000:Овсяный напиток;B101000:Хлеб цельнозерновой;B121000:Хлеб ржаной цельнозерновой;B271000:Хлеб ржано-пшеничный (серый);B511000:Булочка пшеничная;B723100:Брецель;D771600:Круассан;C133000:Овсяные хлопья;C512300:Мюсли без сахара;C515400:Кукурузные хлопья;X820162:Рис варёный;C351032:Бурый рис варёный;E401032:Макароны варёные;E500032:Макароны цельнозерновые варёные;C320032:Гречка варёная;C334032:Пшено варёное;C118032:Киноа варёная;C119132:Булгур варёный;M111300:Молоко 3,5 %;M111200:Молоко 1,5 %;M141300:Йогурт натуральный 3,5 %;Zgrjog10:Греческий йогурт, 10 %;Zelinashonig:Греческий йогурт Elinas с мёдом;M710100:Скир;M713100:Творог обезжиренный (кварк);M711300:Зернёный творог;M130200:Кефир нежирный;M150000:Пахта;M172500:Сметана;M402600:Сыр гауда;M304600:Сыр эмменталь;M032100:Моцарелла;M012200:Фета;M306400:Пармезан;E111132:Яйцо варёное;Y720163:Яичница-болтунья;Q611000:Масло сливочное;Q180000:Рапсовое масло;Q120000:Оливковое масло;Q160000:Льняное масло;Q320000:Подсолнечное масло;H120100:Грецкие орехи;H210100:Миндаль;H130100:Фундук;H170100:Кешью;H110600:Арахис;H310100:Тыквенные семечки;H430100:Семечки подсолнуха;H420100:Кунжут;H410400:Льняное семя дроблёное;H480100:Семена чиа;V416172:Куриная грудка гриль;V486172:Грудка индейки гриль;U010142:Говяжий фарш жареный;U131172:Стейк говяжий;U541172:Свиной шницель гриль;Y1A1000:Гуляш говяжий;Y036122:Котлета немецкая (фрикаделле);Y021312:Колбаска жареная (братвурст);V531182:Говяжья печень жареная;W140000:Салями;W424000:Ветчина варёная;W327000:Ливерная колбаса;T410082:Лосось жареный;T410600:Лосось копчёный;T102132:Сельдь приготовленная;T107600:Скумбрия копчёная;T207152:Сайда на пару;T121172:Тунец гриль;T792132:Мидии варёные;X912033:Пицца Маргарита;Y921062:Дёнер-кебаб;Y943032:Карривурст;X730033:Лазанья;X469033:Борщ (немецкая база);Y038213:Соус болоньезе;S500000:Шоколад;S361000:Жевательный мармелад;K280100:Чипсы картофельные;F850100:Банановые чипсы;G995000:Нори жареные;X9A3050:Гриссини;C532700:Рисовые хлебцы;K290100:Чипсы с меньшим содержанием жира;C546000:Чипсы начос;D041000:Арахисовые палочки (флипсы);D064000:Солёная соломка;C518000:Попкорн солёный;C519000:Попкорн сладкий;D050000:Крекеры;H110700:Арахис жареный солёный;S311000:Леденец;S320000:Карамель с начинкой;S330000:Жевательная конфета;S332000:Сливочная тянучка;S341000:Леденец без сахара;S342000:Мармелад без сахара;S410000:Лакрица;S372000:Маршмеллоу;S582200:Шококус (суфле в шоколаде);S610000:Шоколадная конфета;S539900:Молочный шоколад;S560000:Тёмный шоколад;S580000:Белый шоколад;S464000:Драже в шоколаде;S420000:Марципан;S640000:Ромовый шарик;S465000:Миндаль в сахаре;S680000:Конфеты «ледяной шоколад»;S830000:Батончик мюсли;S241000:Мороженое ванильное;S120000:Мёд;S132000:Варенье, джем;S145000:Шоколадно-ореховая паста;S111000:Сахар;R114000:Соль йодированная;R141100:Кетчуп;N110000:Вода из-под крана;N120000:Минеральная вода;N410100:Кофе;N630000:Чай чёрный;N610100:Чай зелёный;N720100:Травяной чай;F603600:Апельсиновый сок;N330000:Кола;P163000:Пиво светлое;P163100:Пиво безалкогольное;P2A3000:Красное вино сухое';
