// Kör: node tester/test_data.js
// Rimlighetskontroll av data/. Bara uppgifter som inte ändras när nya lagar och rättsfall tillkommer.
const assert = require('assert');
global.window = globalThis;
for (const f of ['lagar', 'rattsfall', 'avgoranden']) require(`../data/${f}.js`);
require('../js/kallkontroll.js');
const st = t => Kallkontroll.kontrollera(t, LAGAR, RATTSFALL, new Date().toISOString().slice(0, 10)).map(x => x.status);

assert.deepStrictEqual(st('44 § förvaltningslagen (2017:900)'), ['finns']);
assert.deepStrictEqual(st('23 kap. 18 a § RB'), ['finns']);
assert.deepStrictEqual(st('2 kap. 1 § skadeståndslagen'), ['finns']);
assert.deepStrictEqual(st('förvaltningslagen (1971:291)'), ['fel']);
assert.deepStrictEqual(st('HFD 2024 ref. 19, NJA 2015 s. 1040'), ['finns', 'finns']);
assert.deepStrictEqual(st('NJA 2013 s. 372, NJA 1995 s. 603'), ['saknas', 'saknas']);

const poster = AVGORANDEN.poster;
assert(poster.length > 0, 'inga avgöranden');
for (const p of poster) assert(p.id && p.domstol && /^\d{4}-\d\d-\d\d$/.test(p.datum), 'ofullständigt avgörande: ' + JSON.stringify(p).slice(0, 200));
console.log(`Data i ordning: ${Object.keys(LAGAR.lagar).length} författningar, ${poster.length} avgöranden, hämtat ${LAGAR.hamtad}`);
