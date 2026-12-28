/* Kopplar ihop sidan med verktygen. */
{
  const $ = id => document.getElementById(id);
  const MAN = 'januari februari mars april maj juni juli augusti september oktober november december'.split(' ');
  const DAG = 'söndag måndag tisdag onsdag torsdag fredag lördag'.split(' ');
  const datum = (iso, medDag) => { const d = Tid.dag(iso); return (medDag ? DAG[d.getUTCDay()] + 'en den ' : 'den ') + d.getUTCDate() + ' ' + MAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear(); };
  const idag = () => new Date().toLocaleDateString('sv-SE');
  const el = (tagg, klass, text) => { const e = document.createElement(tagg); if (klass) e.className = klass; if (text != null) e.textContent = text; return e; };
  const lank = (href, text) => { const a = el('a', '', text); a.href = href; a.rel = 'noopener'; a.target = '_blank'; return a; };
  const kopiera = async (knapp, text) => {
    const fore = knapp.dataset.text || (knapp.dataset.text = knapp.textContent);
    try { await navigator.clipboard.writeText(text); knapp.textContent = 'Kopierat'; } catch (e) { knapp.textContent = 'Kunde inte kopiera'; }
    setTimeout(() => { knapp.textContent = fore; }, 1800);
  };

  /* Rörelse: följer systemets inställning och knappen längst ned */
  const rot = document.documentElement, mindre = matchMedia('(prefers-reduced-motion:reduce)');
  let pausad = false; try { pausad = localStorage.getItem('paus') === '1'; } catch (e) {}
  const stilla = () => pausad || mindre.matches;
  function rorelse() { rot.classList.toggle('stilla', stilla()); $('paus').textContent = pausad ? 'Starta animationerna' : 'Pausa animationerna'; $('paus').hidden = mindre.matches; }
  const syns = new IntersectionObserver(p => p.forEach(x => { if (x.isIntersecting) { x.target.classList.add('syns'); syns.unobserve(x.target); if (x.target.querySelector('[data-tal]')) rakna(x.target.querySelector('[data-tal]')); } }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });

  /* Ljust eller mörkt tema: följer systemet tills besökaren väljer själv */
  const morktSystem = matchMedia('(prefers-color-scheme:dark)');
  const arMork = () => rot.dataset.theme ? rot.dataset.theme === 'dark' : morktSystem.matches;
  function visaTema() { rot.classList.toggle('mork', arMork()); $('tema').setAttribute('aria-label', arMork() ? 'Byt till ljust tema' : 'Byt till mörkt tema'); $('tema').title = $('tema').getAttribute('aria-label'); }
  $('tema').onclick = () => {
    const nytt = arMork() ? 'light' : 'dark', r = $('tema').getBoundingClientRect();
    const byt = () => { rot.dataset.theme = nytt; try { localStorage.setItem('tema', nytt); } catch (e) {} visaTema(); };
    if (!document.startViewTransition || stilla()) return byt();
    rot.style.setProperty('--tx', r.x + r.width / 2 + 'px'); rot.style.setProperty('--ty', r.y + r.height / 2 + 'px'); rot.classList.add('temabyte');
    document.startViewTransition(byt).finished.finally(() => rot.classList.remove('temabyte'));
  };
  morktSystem.addEventListener('change', visaTema); new MutationObserver(visaTema).observe(rot, { attributeFilter: ['data-theme'] }); visaTema();

  /* Vyer */
  const vyer = [...document.querySelectorAll('[data-vy]')];
  function byt() {
    const namn = vyer.some(v => v.dataset.vy === location.hash.slice(1)) ? location.hash.slice(1) : 'start';
    vyer.forEach(v => { v.hidden = v.dataset.vy !== namn; });
    document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + namn ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (namn === 'start') hjalteStart(); else hjalteStopp();
    if (namn === 'overklagandetid') tid();
    if (namn === 'kallkontroll') svep();
  }
  function visa(flytta) {
    const gor = () => { byt(); if (flytta) scrollTo({ top: 0, behavior: 'instant' }); };
    if (flytta && document.startViewTransition && !stilla()) document.startViewTransition(gor); else gor();
  }
  addEventListener('hashchange', () => visa(true));
  $('tillom').addEventListener('click', e => { e.preventDefault(); $('om').scrollIntoView({ behavior: stilla() ? 'auto' : 'smooth' }); });

  /* Källkontroll */
  const ORD = { finns: 'Finns', upphavd: 'Upphävd', saknas: 'Hittades inte', fel: 'Stämmer inte', oklart: 'Kan inte avgöras' };
  const EXEMPEL = 'Ett överklagande ska ha kommit in inom tre veckor från den dag då klaganden fick del av beslutet, 44 § förvaltningslagen (2017:900). Frågan när en handling har kommit in har prövats i HFD 2024 ref. 19 och HFD 2023 ref. 81.\n\nEtt oskäligt avtalsvillkor kan jämkas enligt 36 § avtalslagen (1990:931). Jämför NJA 2015 s. 1040 och NJA 2019 s. 1243.\n\nKommunens skadeståndsansvar vid myndighetsutövning följer av 3 kap. 2 § skadeståndslagen. Biståndet prövades enligt 4 kap. 1 § socialtjänstlagen (2001:453) och 52 § förvaltningslagen.';
  const HJALTAR = [
    'Ett överklagande ska ha kommit in inom tre veckor, 44 § förvaltningslagen. Frågan har prövats i HFD 2024 ref. 19 och HFD 2023 ref. 81. Biståndet prövades enligt 4 kap. 1 § socialtjänstlagen (2001:453) och 52 § förvaltningslagen.',
    'Köparen får häva köpet enligt 39 § köplagen (1990:931). Avtalet jämkades med stöd av 36 § avtalslagen (1990:931). Jämför NJA 2015 s. 1040 och NJA 2019 s. 1243.',
    'Uppsägningen prövades enligt 7 § LAS och 52 § LAS. Arbetsgivaren åberopade AD 2022 nr 5 och AD 2024 nr 140.'
  ];
  const prova = t => Kallkontroll.kontrollera(t, LAGAR, RATTSFALL, idag());

  function markera(mal, text, traffar) {
    mal.replaceChildren(); let i = 0;
    for (const t of traffar) {
      mal.append(text.slice(i, t.start));
      const m = el('mark', t.status, t.text); m.style.setProperty('--i', traffar.indexOf(t)); m.append(el('small', '', ORD[t.status])); m.title = t.info; mal.append(m); i = t.slut;
    }
    mal.append(text.slice(i));
  }
  const ORDNING = ['saknas', 'fel', 'upphavd', 'oklart', 'finns'];
  let senaste = [];
  function kontroll() {
    const text = $('kalltext').value, tr = senaste = prova(text), tal = s => tr.filter(t => t.status === s).length;
    const brister = tal('saknas') + tal('fel') + tal('upphavd');
    $('exempelnot').hidden = text !== EXEMPEL;
    $('summa').textContent = !text.trim() ? 'Klistra in en text så börjar kontrollen.' : !tr.length ? 'Inga hänvisningar hittades.' :
      (brister ? brister + ' av ' + tr.length + ' hänvisningar behöver ses över' : tr.length === 1 ? 'Hänvisningen gav ingen anmärkning' : 'Ingen av ' + tr.length + ' hänvisningar gav anmärkning') + (tal('oklart') ? ', ' + tal('oklart') + ' kan inte avgöras' : '') + '.';
    $('stapel').replaceChildren(...ORDNING.filter(tal).map(s => { const x = el('i', s); x.style.flexGrow = tal(s); return x; }));
    $('utfall').replaceChildren(...[...tr].sort((a, b) => ORDNING.indexOf(a.status) - ORDNING.indexOf(b.status) || a.start - b.start).map((t, n) => {
      const li = el('li', t.status), p = el('p', '', t.info + ' '); li.style.setProperty('--i', n);
      const peka = pa => { const m = $('markerad').querySelectorAll('mark')[tr.indexOf(t)]; if (m) m.classList.toggle('pekad', pa); };
      li.addEventListener('pointerenter', () => peka(true)); li.addEventListener('pointerleave', () => peka(false));
      if (t.lank) p.append(lank(t.lank, 'Öppna källan'));
      li.append(el('b', '', ORD[t.status]), el('q', '', t.text), p); return li;
    }));
    markera($('markerad'), text || 'Här visas din text med markeringar.', tr);
  }
  $('kalltext').addEventListener('input', kontroll);
  function svep() { const g = document.querySelector('.glas'); g.classList.remove('svep'); void g.offsetWidth; g.classList.add('svep'); $('utfall').replaceChildren(...$('utfall').childNodes); }
  $('exempel').onclick = () => { $('kalltext').value = EXEMPEL; kontroll(); svep(); };
  $('provadom').onclick = () => {
    $('kalltext').value = 'Hänvisningar ur Eskilstuna tingsrätts dom i mål T 667-25:\n\nNJA 2013 s. 372\nNJA 1995 s. 603\nNJA 1999 s. 687\nNJA 2002 s. 725\n12 kap. 1 § avtalslagen\n4 § avtalslagen\n\nDen sista paragrafen finns, men handlar om för sen accept och inte om borgen.';
    kontroll(); location.hash = 'kallkontroll';
  };
  $('kalltext').addEventListener('paste', () => setTimeout(svep, 0));
  $('rensa').onclick = () => { $('kalltext').value = ''; kontroll(); $('kalltext').focus(); };
  $('kopierakontroll').onclick = e => kopiera(e.target, senaste.map(t => ORD[t.status] + ': ' + t.text + '. ' + t.info).join('\n'));

  /* Startsidan: dokumentet som granskas rad för rad */
  let hjalteNr = 0, tidur = [];
  const senare = (f, ms) => tidur.push(setTimeout(f, ms));
  function hjalteStopp() { tidur.forEach(clearTimeout); tidur = []; }
  function hjalteStart() {
    hjalteStopp();
    const ark = document.querySelector('.framsida'), text = HJALTAR[hjalteNr % HJALTAR.length], tr = prova(text), fel = tr.filter(t => t.status !== 'finns').length;
    markera($('hjaltetext'), text, tr); $('stampel').textContent = fel + ' av ' + tr.length + ' håller inte';
    const marken = [...$('hjaltetext').querySelectorAll('mark')];
    ark.classList.remove('svep', 'byte'); $('stampel').classList.remove('tryckt');
    if (stilla()) { marken.forEach(m => m.classList.add('klar')); $('stampel').classList.add('tryckt'); return; }
    void ark.offsetWidth;
    const h = ark.offsetHeight, SVEP = 3200, VANTA = 700;
    senare(() => ark.classList.add('svep'), VANTA);
    marken.forEach(m => senare(() => m.classList.add('klar'), VANTA + SVEP * Math.min(1, (m.offsetTop + m.offsetHeight) / h) + m.offsetLeft * .5));
    senare(() => $('stampel').classList.add('tryckt'), VANTA + SVEP + 350);
    senare(() => { ark.classList.add('byte'); $('stampel').classList.remove('tryckt'); }, VANTA + SVEP + 5200);
    senare(() => { hjalteNr++; hjalteStart(); }, VANTA + SVEP + 5700);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hjalteStopp(); else if (!vyer[0].hidden) hjalteStart(); });
  addEventListener('pointermove', e => { if (!stilla() && !vyer[0].hidden) { rot.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); rot.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); } }, { passive: true });

  function dekor() {
    const namn = AVGORANDEN.poster.filter(p => p.namn).slice(0, 12), rad = () => namn.map(p => { const s = el('span', '', '”' + p.namn + '”'); s.append(el('small', '', DOMSTOL[p.domstol] || p.domstol)); return s; });
    $('remsa').replaceChildren(...rad(), ...rad());
    $('kortbild').replaceChildren(...namn.slice(0, 3).map(p => { const k = el('span'); k.append(el('small', '', datum(p.datum)), el('q', '', '”' + p.namn + '”')); return k; }));
    $('prickar').replaceChildren(...Array.from({ length: 28 }, (_, n) => { const x = el('i', n < 21 ? (n === 20 ? 'sist' : 'fyll') : '', n === 0 ? '1' : n === 20 ? '21' : ''); x.style.setProperty('--i', n); return x; }));
  }
  function rakna(e) {
    const S = RATTSFALL.serier, L = Object.values(LAGAR.lagar), antal = s => Kallkontroll.expandera(s).size;
    const mal = { fall: () => Object.entries(S).filter(([k]) => k !== 'NJA s').reduce((n, [, a]) => n + Object.values(a).reduce((m, s) => m + antal(s), 0), 0),
      para: () => L.reduce((n, l) => n + (l[3] ? l[3].split(';').reduce((m, d) => m + antal(d.slice(d.indexOf(':') + 1)), 0) : 0), 0), lagar: () => L.length }[e.dataset.tal]();
    const skriv = n => { e.textContent = Math.round(n).toLocaleString('sv-SE'); }, t0 = performance.now();
    if (stilla()) return skriv(mal);
    const steg = t => { const k = Math.min(1, (t - t0) / 1500); skriv(mal * (1 - (1 - k) ** 4)); if (k < 1) requestAnimationFrame(steg); };
    requestAnimationFrame(steg); setTimeout(() => skriv(mal), 1700);
  }

  /* Överklagandetid */
  const ETIKETT = { kand: 'Dagen du fick del av beslutet', allmanna: 'Dagen då beslutet meddelades', forenklad: 'Dagen då handlingen skickades', juridisk: 'Dagen då handlingen skickades', kungorelse: 'Dagen för beslutet om kungörelsedelgivning' };
  function tid() {
    const satt = $('satt').value, d = $('tiddatum').value, inkom = $('inkom').value;
    $('datumetikett').textContent = ETIKETT[satt];
    if (!d) { $('sista').textContent = 'Välj ett datum'; $('itid').textContent = ''; $('steg').replaceChildren(); $('kalender').replaceChildren(); return; }
    kalender(d, Tid.berakna(satt, d));
    const r = Tid.berakna(satt, d), s = datum(r.sista, true);
    $('sista').textContent = s[0].toUpperCase() + s.slice(1);
    $('itid').textContent = !inkom ? 'Överklagandet ska ha kommit in till beslutsmyndigheten senast då.' :
      inkom < d ? 'Överklagandet kan inte ha kommit in före den dag du angav ovan.' :
      inkom <= r.sista ? 'Överklagandet kom in i rätt tid.' : 'Överklagandet kom in för sent och ska som huvudregel avvisas (45 § förvaltningslagen).';
    $('steg').replaceChildren(...r.steg.map(x => {
      const li = el('li'), t = el('time', '', datum(x.datum, true)), p = el('p', 'not'); t.dateTime = x.datum; p.append(lank(x.url, x.lagrum));
      li.append(el('b', '', x.rubrik), t, el('p', '', x.text), p); return li;
    }));
  }
  function kalender(d, r) {
    const fran = Tid.dag(d), start = Tid.dag(r.start), slut = Tid.dag(r.sista), frist = new Date(start.getTime() + 21 * 864e5), DYGN = 864e5;
    const forst = new Date(fran.getTime() - ((fran.getUTCDay() + 6) % 7) * DYGN), sist = new Date(slut.getTime() + ((7 - slut.getUTCDay()) % 7) * DYGN), rutor = [];
    for (const v of ['mån', 'tis', 'ons', 'tors', 'fre', 'lör', 'sön']) rutor.push(el('b', '', v));
    let n = 0;
    for (let x = forst; x <= sist; x = new Date(x.getTime() + DYGN)) {
      const i = Tid.iso(x), h = Tid.helgdag(x), c = el('span'), ord = i === r.sista ? 'Sista dag' : i === r.start ? 'Tiden börjar' : i === d ? ($('satt').value === 'kungorelse' ? 'Beslut' : 'Skickat') : i === Tid.iso(frist) ? 'Tre veckor' + (h && h !== 'lördag' && h !== 'söndag' ? ', ' + h : '') : h && h !== 'lördag' && h !== 'söndag' ? h : '';
      c.className = [i === r.sista ? 'sista' : i === r.start ? 'start' : x > start && x <= slut ? 'tid' : x >= fran && x < start ? 'vantan' : 'utanfor', h ? 'ledig' : ''].join(' ');
      if (x >= fran && x <= slut) c.style.setProperty('--i', n++); else c.style.setProperty('--i', 0);
      c.append(el('i', '', x.getUTCDate() === 1 || rutor.length === 7 ? x.getUTCDate() + ' ' + MAN[x.getUTCMonth()].slice(0, 3) : x.getUTCDate())); if (ord) c.append(el('small', '', ord));
      rutor.push(c);
    }
    $('kalender').setAttribute('role', 'img'); $('kalender').setAttribute('aria-label', 'Kalender från ' + datum(d) + ' till ' + datum(r.sista));
    $('kalender').replaceChildren(...rutor);
  }
  $('tidform').addEventListener('input', tid); $('tidform').addEventListener('submit', e => e.preventDefault());

  /* Praxisbevakning */
  const DOMSTOL = { HDO: 'Högsta domstolen', HFD: 'Högsta förvaltningsdomstolen', MIOD: 'Migrationsöverdomstolen', MMOD: 'Mark- och miljööverdomstolen', PMOD: 'Patent- och marknadsöverdomstolen', ADO: 'Arbetsdomstolen', HSV: 'Svea hovrätt', HYOD: 'Svea hovrätt (hyresmål)', HGO: 'Göta hovrätt', HVS: 'Hovrätten för Västra Sverige', HSB: 'Hovrätten över Skåne och Blekinge', HNN: 'Hovrätten för Nedre Norrland', HON: 'Hovrätten för Övre Norrland', KST: 'Kammarrätten i Stockholm', KGG: 'Kammarrätten i Göteborg', KSU: 'Kammarrätten i Sundsvall', KJO: 'Kammarrätten i Jönköping' };
  const TYP = { prejudikat: 'Prejudikat', 'vägledande': 'Vägledande avgörande', 'prövningstillstånd': 'Prövningstillstånd' };
  const P = AVGORANDEN.poster, unika = f => [...new Set(P.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'sv'));
  for (const k of unika(p => p.domstol)) $('domstol').append(new Option(DOMSTOL[k] || k, k));
  for (const o of unika(p => p.omrade)) $('omrade').append(new Option(o, o));
  $('praxisingress').textContent = (AVGORANDEN.komplett ? 'De ' + P.length + ' senaste vägledande avgörandena och prövningstillstånden' : 'Ett urval om ' + P.length + ' vägledande avgöranden och prövningstillstånd') + ', från ' + datum(P[P.length - 1].datum) + ' till ' + datum(P[0].datum) + '.';
  let urval = [];
  const rubrik = p => p.namn ? '”' + p.namn + '”' : p.referat || p.nyckelord[0] || 'Mål ' + p.mal;
  const adress = p => 'https://rattspraxis.etjanst.domstol.se/sok/publicering/' + encodeURIComponent(p.id);
  function praxis() {
    const ord = $('sok').value.toLowerCase().split(/\s+/).filter(Boolean), d = $('domstol').value, t = $('typ').value, o = $('omrade').value;
    urval = P.filter(p => (!d || p.domstol === d) && (!t || p.typ === t) && (!o || p.omrade === o) &&
      ord.every(w => [p.namn, p.mal, p.referat, p.text, p.omrade, DOMSTOL[p.domstol], ...p.nyckelord, ...p.lagar].join(' ').toLowerCase().includes(w)));
    $('antal').textContent = urval.length === 1 ? '1 avgörande' : urval.length + ' avgöranden';
    $('kopiera').hidden = !urval.length;
    if (!urval.length) return $('poster').replaceChildren(el('p', '', 'Inget avgörande matchar. Ta bort ett filter eller sök på ett annat ord.'));
    const dagar = new Map(); urval.slice(0, 200).forEach(p => dagar.set(p.datum, [...(dagar.get(p.datum) || []), p]));
    let n = 0;
    $('poster').replaceChildren(...[...dagar].map(([d, lista]) => {
      const g = el('div', 'dag'), v = el('time'), x = Tid.dag(d), h = el('div'); v.dateTime = d;
      v.append(el('b', '', x.getUTCDate()), el('span', '', MAN[x.getUTCMonth()] + ' ' + x.getUTCFullYear()));
      h.append(...lista.map(p => {
        const a = el('article'), m = el('p', 'not'), t = el('p', 'typ', [TYP[p.typ] || p.typ, DOMSTOL[p.domstol] || p.domstol, p.omrade].filter(Boolean).join(', ')); a.style.setProperty('--i', Math.min(n++, 8)); a.dataset.typ = p.typ[0] === 'p' && p.typ[2] === 'ö' ? 'pt' : p.typ[0];
        m.append('Mål ' + p.mal + (p.referat && p.namn ? ', ' + p.referat : '') + '. ', lank(adress(p), 'Läs avgörandet')); a.append(t, el('h3', '', rubrik(p)), el('p', '', p.text), m); return a;
      })); g.append(v, h); return g;
    }));
  }
  for (const id of ['sok', 'domstol', 'typ', 'omrade']) $(id).addEventListener('input', praxis);
  $('kopiera').onclick = e => kopiera(e.target, urval.map(p => [datum(p.datum), DOMSTOL[p.domstol] || p.domstol, 'mål ' + p.mal, rubrik(p)].join(', ') + '\n' + p.text + '\n' + adress(p)).join('\n\n'));

  /* Fälten överlever när sidan laddas om i en ny version */
  const FALT = ['kalltext', 'satt', 'tiddatum', 'inkom', 'sok', 'domstol', 'typ', 'omrade'];
  function starta(sparat) {
    $('kalltext').value = EXEMPEL; $('tiddatum').value = idag();
    for (const id of FALT) if (sparat && typeof sparat[id] === 'string') $(id).value = sparat[id];
    dekor(); rorelse();
    $('registernot').textContent = LAGAR.komplett ? 'Registret innehåller ' + Object.keys(LAGAR.lagar).length.toLocaleString('sv-SE') + ' författningar.' :
      'Startregistret innehåller ' + Object.keys(LAGAR.lagar).length + ' av de vanligaste lagarna och NJA-sidor från 2015 och fyra äldre år. När uppdateringsskriptet har körts ingår hela registret.';
    $('datadatum').textContent = 'Hämtade ' + datum(LAGAR.hamtad) + '.';
    kontroll(); praxis(); visa();
    document.querySelectorAll('.fram').forEach(e => syns.observe(e));
  }
  $('paus').onclick = () => { pausad = !pausad; try { localStorage.setItem('paus', pausad ? '1' : '0'); } catch (e) {} rorelse(); if (!vyer[0].hidden) hjalteStart(); };
  mindre.addEventListener('change', () => { rorelse(); if (!vyer[0].hidden) hjalteStart(); });
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => Object.fromEntries(FALT.map(id => [id, $(id).value])));
  if (hot && hot.ready) hot.ready(starta); else starta(hot && hot.data);
}
