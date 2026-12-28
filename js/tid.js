/* Överklagandetid enligt förvaltningslagen, skriven som regler med lagrum.
   Varje regel är en egen funktion, så att man kan läsa koden bredvid lagtexten. */
(function (rot) {
  const DYGN = 864e5;
  const dag = iso => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d, 12)); };
  const iso = d => d.toISOString().slice(0, 10);
  const plus = (d, n) => new Date(d.getTime() + n * DYGN);
  const RIKS = 'https://data.riksdagen.se/dokument/sfs-';

  function pask(ar) {                   // Gauss/Meeus, gregorianska kalendern
    const a = ar % 19, b = Math.floor(ar / 100), c = ar % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
    return new Date(Date.UTC(ar, Math.floor(n / 31) - 1, (n % 31) + 1, 12));
  }
  const lordag = (ar, m, d) => { let x = new Date(Date.UTC(ar, m - 1, d, 12)); while (x.getUTCDay() !== 6) x = plus(x, 1); return x; };

  // Lag (1989:253) om allmänna helgdagar, samt de aftnar som 2 § lagen (1930:173) likställer med helgdag.
  function helgdag(d) {
    const ar = d.getUTCFullYear(), p = pask(ar), s = iso(d);
    const lista = {
      [ar + '-01-01']: 'nyårsdagen', [ar + '-01-06']: 'trettondedag jul', [ar + '-05-01']: 'första maj', [ar + '-06-06']: 'nationaldagen',
      [ar + '-12-24']: 'julafton', [ar + '-12-25']: 'juldagen', [ar + '-12-26']: 'annandag jul', [ar + '-12-31']: 'nyårsafton',
      [iso(plus(p, -2))]: 'långfredagen', [iso(p)]: 'påskdagen', [iso(plus(p, 1))]: 'annandag påsk',
      [iso(plus(p, 39))]: 'Kristi himmelsfärdsdag', [iso(plus(p, 49))]: 'pingstdagen',
      [iso(plus(lordag(ar, 6, 20), -1))]: 'midsommarafton', [iso(lordag(ar, 6, 20))]: 'midsommardagen', [iso(lordag(ar, 10, 31))]: 'alla helgons dag'
    };
    return lista[s] || (d.getUTCDay() === 0 ? 'söndag' : d.getUTCDay() === 6 ? 'lördag' : '');
  }

  const REGLER = {
    kand: { lagrum: '44 § förvaltningslagen', url: RIKS + '2017-900.html', text: 'Tiden räknas från den dag då den som överklagar fick del av beslutet.', start: d => d },
    allmanna: { lagrum: '44 § förvaltningslagen', url: RIKS + '2017-900.html', text: 'För en part som företräder det allmänna räknas tiden från den dag då beslutet meddelades.', start: d => d },
    forenklad: { lagrum: '26 § delgivningslagen', url: RIKS + '2010-1932.html', text: 'Förenklad delgivning har skett två veckor efter att handlingen skickades, om kontrollmeddelande skickats på föreskrivet sätt och det inte framstår som osannolikt att handlingen kommit fram.', start: d => plus(d, 14) },
    juridisk: { lagrum: '30 § delgivningslagen', url: RIKS + '2010-1932.html', text: 'Särskild delgivning med juridisk person har skett två veckor efter att handlingen skickades, på motsvarande villkor.', start: d => plus(d, 14) },
    kungorelse: { lagrum: '51 § delgivningslagen', url: RIKS + '2010-1932.html', text: 'Kungörelsedelgivning har skett två veckor efter beslutet om kungörelsedelgivning, om kungörandet och övriga åtgärder skett i tid.', start: d => plus(d, 14) }
  };

  function berakna(satt, datum) {
    const r = REGLER[satt], start = r.start(dag(datum)), steg = [];
    steg.push({ rubrik: 'Tiden börjar löpa', datum: iso(start), text: r.text, lagrum: r.lagrum, url: r.url });
    const slut = plus(start, 21);
    steg.push({ rubrik: 'Tre veckor har gått', datum: iso(slut), text: 'Överklagandet ska ha kommit in inom tre veckor. Tiden löper ut samma veckodag som den började.', lagrum: '44 § förvaltningslagen och 1 § lagen (1930:173) om beräkning av lagstadgad tid', url: RIKS + '1930-173.html' });
    let sista = slut; const hinder = [];
    while (helgdag(sista)) { hinder.push(helgdag(sista)); sista = plus(sista, 1); }
    steg.push(hinder.length
      ? { rubrik: 'Dagen flyttas fram', datum: iso(sista), text: 'Sista dagen infaller på ' + hinder[0] + '. Överklagandet får då komma in nästa vardag.', lagrum: '2 § lagen (1930:173) om beräkning av lagstadgad tid', url: RIKS + '1930-173.html' }
      : { rubrik: 'Dagen är en vardag', datum: iso(sista), text: 'Sista dagen är varken lördag, helgdag, midsommarafton, julafton eller nyårsafton. Den flyttas därför inte.', lagrum: '2 § lagen (1930:173) om beräkning av lagstadgad tid', url: RIKS + '1930-173.html' });
    return { sista: iso(sista), start: iso(start), steg };
  }
  rot.Tid = { berakna, helgdag, dag, iso, REGLER, pask };
})(typeof window !== 'undefined' ? window : globalThis);
