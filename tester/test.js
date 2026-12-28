// Kör: node tester/test.js
// Använder en fast kopia av registren (tester/fast), så att ny data aldrig ändrar utfallet.
const assert = require('assert');
global.window = globalThis;
for (const f of ['./fast/lagar.js', './fast/rattsfall.js', '../js/kallkontroll.js', '../js/tid.js']) require(f);
const L = { ...LAGAR, komplett: false }, R = RATTSFALL, IDAG = '2026-12-27';
const st = (t, l = L) => Kallkontroll.kontrollera(t, l, R, IDAG).map(x => [x.text, x.status]);
let n = 0; const lika = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };

// Källkontroll: lagrum
lika(st('44 § förvaltningslagen (2017:900)'), [['44 § förvaltningslagen (2017:900)', 'finns']]);
lika(st('enligt 52 § förvaltningslagen'), [['52 § förvaltningslagen', 'saknas']]);
lika(st('36 § avtalslagen och 2 kap. 1 § skadeståndslagen'), [['36 § avtalslagen', 'finns'], ['2 kap. 1 § skadeståndslagen', 'finns']]);
lika(st('2 kap. 9 § skadeståndslagen (1972:207)'), [['2 kap. 9 § skadeståndslagen (1972:207)', 'saknas']]);
lika(st('4 kap. 1 § socialtjänstlagen (2001:453)'), [['4 kap. 1 § socialtjänstlagen (2001:453)', 'upphavd']]);
lika(st('30 kap. 1 § första stycket 2 aktiebolagslagen'), [['30 kap. 1 § första stycket 2 aktiebolagslagen', 'finns']]);
lika(st('23 kap. 18 a § andra stycket RB'), [['23 kap. 18 a § andra stycket RB', 'finns']]);
lika(st('5–8 §§ förvaltningslagen'), [['5–8 §§ förvaltningslagen', 'finns']]);
lika(st('48-51 §§ förvaltningslagen'), [['48-51 §§ förvaltningslagen', 'saknas']]);
lika(st('33 och 44 §§ FL'), [['33 och 44 §§ FL', 'finns']]);
lika(st('43 § och 44 § förvaltningslagen'), [['43 §', 'finns'], ['44 § förvaltningslagen', 'finns']]);
lika(st('44 § förvaltningslagen. Av 45 § samma lag följer')[1], ['45 § samma lag', 'finns']);
lika(st('förvaltningslagen (1971:291)'), [['1971:291', 'fel']]);
lika(st('7 § förvaltningslagen (1986:223)'), [['7 § förvaltningslagen (1986:223)', 'upphavd']]);
lika(st('2 § lagen (1930:173) om beräkning av lagstadgad tid'), [['2 § lagen (1930:173)', 'finns']]);
lika(st('3 § skadeståndslagen'), [['3 § skadeståndslagen', 'oklart']]);
lika(st('2 kap. 5 § förvaltningslagen'), [['2 kap. 5 § förvaltningslagen', 'saknas']]);
lika(st('6 § LVU'), [['6 § LVU', 'finns']]);                       // upphävs först 2027-01-01
lika(Kallkontroll.kontrollera('6 § LVU', L, R, '2027-01-02')[0].status, 'upphavd');
lika(st('lagen (2019:9999) om något', { ...L, komplett: true }), [['2019:9999', 'saknas']]);
lika(st('lagen (2019:9999) om något'), [['2019:9999', 'oklart']]);
lika(st('prop. 2016/17:180 s. 10 och SOU 2010:29').map(x => x[1]), ['oklart', 'oklart']);
lika(st('7 kap. 15 § OSL'), [['7 kap. 15 § OSL', 'oklart']]);
lika(st('Klockan 12.30 den 5 maj betalades 44 kronor.'), []);
// Källkontroll: rättsfall
lika(st('HFD 2024 ref. 19, NJA 2015 s. 1040, NJA 2025:94, MÖD 2020:1, AD 2022 nr 5').map(x => x[1]), ['finns', 'finns', 'finns', 'finns', 'finns']);
lika(st('HFD 2023 ref. 81'), [['HFD 2023 ref. 81', 'saknas']]);
lika(st('NJA 2019 s. 1243'), [['NJA 2019 s. 1243', 'saknas']]);
lika(st('HFD 2026 ref. 60'), [['HFD 2026 ref. 60', 'oklart']]);     // kan vara nyare än registret
lika(st('AD 1995 nr 1'), [['AD 1995 nr 1', 'oklart']]);             // serien är inte fullständig
lika(st('NJA 2031 s. 3'), [['NJA 2031 s. 3', 'saknas']]);
lika(st('PMÖD 2020:3').length, 1);
// De påhittade hänvisningarna i Eskilstuna tingsrätts dom T 667-25
lika(st('NJA 2013 s. 372, NJA 1995 s. 603, NJA 1999 s. 687, NJA 2002 s. 725, 12 kap. 1 § avtalslagen, 4 § avtalslagen').map(x => x[1]), ['saknas', 'saknas', 'saknas', 'saknas', 'saknas', 'finns']);

// Överklagandetid
const s = (a, b) => Tid.berakna(a, b).sista;
lika(s('kand', '2023-05-05'), '2023-05-26');       // samma frist som i HFD 2024 ref. 19
lika(s('kand', '2026-12-03'), '2026-12-28');       // julafton -> måndag efter jul
lika(s('kand', '2026-12-10'), '2027-01-04');       // nyårsafton -> 4 januari
lika(s('kand', '2027-03-05'), '2027-03-30');       // långfredagen -> tisdag efter påsk
lika(s('kand', '2027-06-04'), '2027-06-28');       // midsommarafton -> måndag
lika(s('forenklad', '2027-02-01'), '2027-03-08');  // 14 + 21 dagar
lika(s('allmanna', '2027-02-01'), '2027-02-22');
lika([2024, 2025, 2026, 2027].map(y => Tid.iso(Tid.pask(y))), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28']);
lika(Tid.helgdag(Tid.dag('2026-10-31')), 'alla helgons dag');
console.log(n + ' tester klara, inga fel');
