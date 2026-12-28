/* Källkontroll: hittar hänvisningar till lagar och rättsfall i en text och slår upp dem i registren.
   Verktyget prövar om källan finns, inte om den stöder det som påstås i texten. */
(function (rot) {
  // Vedertagna kortnamn och förkortningar som inte framgår av författningens rubrik.
  const ALIAS = {
    'avtalslagen': '1915:218', 'AvtL': '1915:218', 'regeringsformen': '1974:152', 'RF': '1974:152',
    'skadeståndslagen': '1972:207', 'SkL': '1972:207', 'köplagen': '1990:931', 'KöpL': '1990:931',
    'konsumentköplagen': '2022:260', 'KKöpL': '2022:260', 'konsumenttjänstlagen': '1985:716', 'KTjL': '1985:716',
    'rättegångsbalken': '1942:740', 'RB': '1942:740', 'brottsbalken': '1962:700', 'BrB': '1962:700',
    'jordabalken': '1970:994', 'JB': '1970:994', 'förvaltningslagen': '2017:900', 'FL': '2017:900',
    'förvaltningsprocesslagen': '1971:291', 'FPL': '1971:291', 'kommunallagen': '2017:725', 'KL': '2017:725',
    'offentlighets- och sekretesslagen': '2009:400', 'OSL': '2009:400', 'LOU': '2016:1145',
    'upphandlingslagen': '2016:1145', 'socialtjänstlagen': '2025:400', 'SoL': '2025:400', 'LVU': '1990:52',
    'LVM': '1988:870', 'LSS': '1993:387', 'socialförsäkringsbalken': '2010:110', 'SFB': '2010:110',
    'inkomstskattelagen': '1999:1229', 'IL': '1999:1229', 'skatteförfarandelagen': '2011:1244', 'SFL': '2011:1244',
    'mervärdesskattelagen': '2023:200', 'ML': '2023:200', 'aktiebolagslagen': '2005:551', 'ABL': '2005:551',
    'konkurslagen': '1987:672', 'KonkL': '1987:672', 'anställningsskyddslagen': '1982:80', 'LAS': '1982:80',
    'medbestämmandelagen': '1976:580', 'MBL': '1976:580', 'diskrimineringslagen': '2008:567', 'DiskL': '2008:567',
    'arbetsmiljölagen': '1977:1160', 'AML': '1977:1160', 'upphovsrättslagen': '1960:729', 'URL': '1960:729',
    'varumärkeslagen': '2010:1877', 'VmL': '2010:1877', 'marknadsföringslagen': '2008:486', 'MFL': '2008:486',
    'avtalsvillkorslagen': '1994:1512', 'miljöbalken': '1998:808', 'MB': '1998:808',
    'plan- och bygglagen': '2010:900', 'PBL': '2010:900', 'utlänningslagen': '2005:716', 'UtlL': '2005:716',
    'körkortslagen': '1998:488', 'dataskyddslagen': '2018:218', 'skiljeförfarandelagen': '1999:116', 'LSF': '1999:116',
    'äktenskapsbalken': '1987:230', 'ÄktB': '1987:230', 'ärvdabalken': '1958:637', 'ÄB': '1958:637',
    'föräldrabalken': '1949:381', 'FB': '1949:381', 'delgivningslagen': '2010:1932', 'ärendelagen': '1996:242',
    'skuldebrevslagen': '1936:81', 'SkbrL': '1936:81', 'LHF': '1991:980', 'värdepappersmarknadslagen': '2007:528',
    'fastighetsbildningslagen': '1970:988', 'FBL': '1970:988', 'tryckfrihetsförordningen': '1949:105', 'TF': '1949:105',
    'yttrandefrihetsgrundlagen': '1991:1469', 'YGL': '1991:1469', 'personuppgiftslagen': '1998:204', 'PUL': '1998:204',
    'FDI-lagen': '2023:560', 'helgdagslagen': '1989:253'
  };
  const FORK = Object.keys(ALIAS).filter(k => /^[A-ZÅÄÖ]/.test(k) && !/-/.test(k)).sort((a, b) => b.length - a.length);

  const ORD = '(?:första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde|nionde|tionde|sista)';
  const KVAL = '(?:\\s+(?:' + ORD + '(?:\\s*(?:och|eller|samt|–|-)\\s*' + ORD + ')?\\s+(?:stycket|meningen|punkten|strecksatsen)' +
    '|(?:punkten|p\\.?|st\\.?|men\\.?|mom\\.?)(?:\\s*\\d+(?!\\d|\\s*[a-z]?\\s*§|\\s*kap))?|\\d+(?!\\d|\\s*[a-z]?\\s*§|\\s*kap)(?:\\s*(?:st|p|mom|men)\\b\\.?)?|(?:och|eller|samt|–|-)\\s*\\d+(?!\\d|\\s*[a-z]?\\s*§|\\s*kap)|[a-z]\\)))*';
  const NAMN = '(?:(?:offentlighets- och sekretess|plan- och bygg|FDI-|[a-zåäö]*)(?:lagen|balken|förordningen|formen|grundlagen)' +
    '(?:\\s+\\((?:1[5-9]|20)\\d{2}:\\d{1,4}\\))?|(?:' + FORK.join('|') + ')(?![A-Za-zÅÄÖåäö])|samma\\s+(?:lag|balk|förordning))';
  const PNR = '\\d{1,3}(?:\\s?[a-z](?![a-zåäö]))?';
  const RE_PARA = new RegExp('(?:(\\d{1,3}(?:\\s?[a-z])?)\\s*kap\\.?\\s+)?(' + PNR + '(?:\\s*(?:,|och|eller|samt|–|-)\\s*' + PNR + ')*)\\s*§§?(' + KVAL + ')(?:,?\\s+(?:i\\s+)?(' + NAMN + '))?', 'gi');
  const RE_FALL = [
    [/NJA\s+(\d{4})\s+s\.?\s*(\d{1,4})/g, m => ['NJA s', +m[1], +m[2]]],
    [/(PMÖD|MÖD|NJA|RH|MIG|MD|RK)\s+(\d{4}):(\d{1,3})(?!\d)/g, m => [m[1], +m[2], +m[3]]],
    [/(HFD|RÅ)\s+(\d{4})\s+(ref|not)\.?\s*(\d{1,3})/gi, m => [m[1].toUpperCase() + ' ' + m[3].toLowerCase(), +m[2], +m[4]]],
    [/AD\s+(\d{4})\s+nr\.?\s*(\d{1,3})/g, m => ['AD', +m[1], +m[2]]]
  ];
  const RE_SFS = /((?:1[5-9]|20)\d{2}):(\d{1,4})(?!\d)/g;
  const RE_FORARB = /(SOU|Ds|[Dd]ir\.?|[Pp]rop\.?|[Bb]et\.?|[Rr]skr\.?)\s+(\d{4}(?:\/\d{2,4})?:[A-ZÅÄÖa-z]*\d+)/g;

  function expandera(s) {              // "1-3,3a,5" -> Set
    const ut = new Set();
    for (const d of s.split(',')) {
      const m = d.match(/^(\d+)-(\d+)$/);
      if (m) for (let i = +m[1]; i <= +m[2]; i++) ut.add(String(i)); else ut.add(d);
    }
    return ut;
  }
  function kapitel(s) {                // "1:1-3;2:1" -> Map(kapitel -> Set)
    const ut = new Map();
    for (const d of s.split(';')) { const i = d.indexOf(':'); ut.set(i < 0 ? '' : d.slice(0, i), expandera(i < 0 ? d : d.slice(i + 1))); }
    return ut;
  }
  const lank = nr => 'https://data.riksdagen.se/dokument/sfs-' + nr.replace(':', '-') + '.html';
  const PRAXIS = 'https://rattspraxis.etjanst.domstol.se/sok/sokning';

  function grundnamn(namn) {           // "förvaltningslagen" -> "förvaltningslag"
    return namn.toLowerCase().replace(/lagen$/, 'lag').replace(/balken$/, 'balk').replace(/förordningen$/, 'förordning').replace(/formen$/, 'form');
  }

  function hittaLag(namn, reg) {
    const nr = (namn.match(/\(([\d]{4}:\d{1,4})\)/) || [])[1];
    const kort = namn.replace(/\s*\(.*$/, '').trim();
    const viaAlias = ALIAS[kort] || ALIAS[kort.toLowerCase()];
    const generisk = /^(lagen|förordningen|balken)$/i.test(kort);
    if (nr) {
      const post = reg.lagar[nr];
      let felnamn = false;
      if (post && !generisk && viaAlias !== nr) {
        const titel = post[0].toLowerCase(), g = grundnamn(kort);
        felnamn = !(titel.startsWith(g + ' (') || titel.includes(g));
      }
      return { nr, felnamn, viaAlias };
    }
    if (viaAlias) return { nr: viaAlias };
    if (generisk) return null;
    const g = grundnamn(kort) + ' (';
    const tr = Object.keys(reg.lagar).filter(k => reg.lagar[k][0].toLowerCase().startsWith(g));
    const gall = tr.filter(k => !reg.lagar[k][2]);
    if (gall.length === 1) return { nr: gall[0] };
    if (!gall.length && tr.length === 1) return { nr: tr[0] };
    return null;
  }

  function lagstatus(nr, reg, idag) {
    const post = reg.lagar[nr];
    if (!post) return reg.komplett
      ? { status: 'saknas', info: 'SFS ' + nr + ' finns inte bland grundförfattningarna i riksdagens register. Numret kan vara fel, eller höra till en ändringsförfattning.' }
      : { status: 'oklart', info: 'SFS ' + nr + ' ingår inte i startregistret. Kontrollera hos riksdagen.', lank: lank(nr) };
    const upph = post[2];
    if (upph && (upph === 'ja' || upph <= idag))
      return { status: 'upphavd', info: post[0] + ' är upphävd' + (upph === 'ja' ? '' : ' sedan den ' + datum(upph)) + '.', lank: lank(nr) };
    return { status: 'finns', info: post[0] + (post[1] ? ', ändrad t.o.m. SFS ' + post[1] : '') + '.' +
      (upph ? ' Upphör att gälla den ' + datum(upph) + '.' : ''), lank: lank(nr) };
  }
  const MAN = 'januari februari mars april maj juni juli augusti september oktober november december'.split(' ');
  function datum(iso) { const [a, m, d] = iso.split('-').map(Number); return d + ' ' + MAN[m - 1] + ' ' + a; }

  function paragrafer(lista) {         // "5–8" eller "3 och 4 a" -> ["5","6","7","8"]
    const ut = [], del = lista.replace(/\s+/g, ' ').split(/\s*(,|och|eller|samt|–|-)\s*/i);
    for (let i = 0; i < del.length; i += 2) {
      const p = del[i].replace(/\s/g, '').toLowerCase();
      if (i && /[–-]/.test(del[i - 1])) {
        const fr = parseInt(ut[ut.length - 1]), till = parseInt(p);
        if (/^\d+$/.test(ut[ut.length - 1]) && till > fr && till - fr < 200) { for (let n = fr + 1; n < till; n++) ut.push(String(n)); }
      }
      if (p) ut.push(p);
    }
    return ut;
  }

  function provaParagraf(nr, kap, paras, reg, bas) {
    const post = reg.lagar[nr];
    if (!post || post[3] === null || post[3] === undefined)
      return bas.status === 'finns' ? { ...bas, status: 'oklart', info: bas.info + ' Lagen finns, men dess paragrafer är inte indexerade.' } : bas;
    const k = kapitel(post[3]), upph = new Set((post[4] || '').split(',').filter(Boolean));
    const ettKap = k.has('') ; let mangd, plats = '';
    if (kap) {
      if (ettKap) return { ...bas, status: 'saknas', info: post[0] + ' är inte indelad i kapitel, men texten anger ' + kap + ' kap.' };
      if (!k.has(kap)) return { ...bas, status: 'saknas', info: kap + ' kap. finns inte i ' + post[0] + '.' };
      mangd = k.get(kap); plats = kap + ':';
    } else if (ettKap) mangd = k.get('');
    else {                              // löpande paragrafnumrering (t.ex. avtalslagen) kräver inget kapitel
      const alla = [...k.values()].flatMap(s => [...s]), unika = new Set(alla);
      if (unika.size !== alla.length) return { ...bas, status: 'oklart', info: 'Texten anger inget kapitel, men ' + post[0] + ' är indelad i kapitel med egen numrering.' };
      mangd = unika;
    }
    const saknas = paras.filter(p => !mangd.has(p));
    if (saknas.length) {
      const max = Math.max(...[...mangd].map(p => parseInt(p)));
      return { ...bas, status: 'saknas', info: saknas.join(', ') + ' § hittades inte i ' + (kap ? kap + ' kap. ' : '') + post[0] + '. Sista paragrafen är ' + max + ' §.' };
    }
    const bort = paras.filter(p => upph.has(plats + p));
    if (bort.length) return { ...bas, status: 'upphavd', info: (kap ? kap + ' kap. ' : '') + bort.join(', ') + ' § ' + post[0] + ' har upphävts.' };
    return bas;
  }

  function antal(s) { return s.size; }
  function serieKomplett(reg, serie, ar) {   // är nummerserien obruten det året?
    const s = reg.serier[serie] && reg.serier[serie][ar];
    if (!s) return false;
    const m = expandera(s), max = Math.max(...[...m].map(Number));
    return antal(m) / max >= 0.97;
  }

  function provaFall([serie, ar, nr], reg, idag) {
    const regAr = +reg.hamtad.slice(0, 4), s = reg.serier[serie] && reg.serier[serie][ar];
    if (ar > +idag.slice(0, 4)) return { status: 'saknas', info: 'Årtalet ligger i framtiden.' };
    if (!s) return { status: 'oklart', info: 'Registret omfattar inte ' + serie.replace(' s', '').replace(' ref', ' (ref.)').replace(' not', ' (not.)') + ' från ' + ar + '. Kontrollera i en rättsdatabas.', lank: PRAXIS };
    const m = expandera(s);
    if (m.has(String(nr))) return { status: 'finns', info: 'Finns bland Domstolsverkets publicerade referat.', lank: PRAXIS };
    const tal = [...m].map(Number).sort((a, b) => a - b), max = tal[tal.length - 1];
    const nytt = ar >= regAr && nr > max;
    if (nytt) return { status: 'oklart', info: 'Registret hämtades den ' + datum(reg.hamtad) + ' och slutade då vid ' + (serie === 'NJA s' ? 's. ' : 'nummer ') + max + '. Avgörandet kan vara nyare.', lank: PRAXIS };
    if (serie === 'NJA s') {
      const fore = tal.filter(t => t < nr).pop();
      if (!serieKomplett(reg, 'NJA', ar)) return { status: 'oklart', info: 'Registret är inte fullständigt för ' + ar + '.', lank: PRAXIS };
      return { status: 'saknas', info: 'Inget referat börjar på s. ' + nr + ' i NJA ' + ar + '.' + (fore ? ' Sidan ligger efter början av NJA ' + ar + ' s. ' + fore + '. Hänvisningen kan avse en sida inne i det referatet.' : ''), lank: PRAXIS };
    }
    if (!serieKomplett(reg, serie, ar)) return { status: 'oklart', info: 'Finns inte i registret, men registret är inte fullständigt för ' + ar + '.', lank: PRAXIS };
    return { status: 'saknas', info: nr > max ? 'Serien slutar vid nummer ' + max + ' det året.' : 'Numret saknas i serien det året.', lank: PRAXIS };
  }

  function kontrollera(text, LAGAR, RATTSFALL, idag) {
    idag = idag || new Date().toLocaleDateString('sv-SE');
    const t = text.replace(/\u00a0/g, ' ').replace(/\u202f/g, ' '), traffar = [], tagna = [];
    const ledig = (a, b) => !tagna.some(([x, y]) => a < y && b > x);
    const ta = (a, b, typ, r) => { tagna.push([a, b]); traffar.push({ start: a, slut: b, text: text.slice(a, b), typ, ...r }); };

    for (const [re, f] of RE_FALL) for (const m of t.matchAll(re)) {
      if (/[A-ZÅÄÖ]/.test(t[m.index - 1] || '') || !ledig(m.index, m.index + m[0].length)) continue;
      ta(m.index, m.index + m[0].length, 'Rättsfall', provaFall(f(m), RATTSFALL, idag));
    }
    for (const m of t.matchAll(RE_FORARB)) if (ledig(m.index, m.index + m[0].length))
      ta(m.index, m.index + m[0].length, 'Förarbete', { status: 'oklart', info: 'Förarbeten kontrolleras inte i den här versionen.' });

    // Paragrafhänvisningar. Den som saknar lagnamn ärver från nästa led i samma uppräkning ("36 § och 2 § avtalslagen").
    const p = [...t.matchAll(RE_PARA)].filter(m => ledig(m.index, m.index + m[0].length))
      .map(m => ({ a: m.index, b: m.index + m[0].trimEnd().length, kap: m[1] && m[1].replace(/\s/g, '').toLowerCase(), paras: paragrafer(m[2]), namn: m[4] }));
    for (let i = p.length - 2; i >= 0; i--)
      if (!p[i].namn && p[i + 1].namn && /^\s*(?:,|och|eller|samt)\s*(?:enligt\s+|i\s+)?$/.test(t.slice(p[i].b, p[i + 1].a))) { p[i].namn = p[i + 1].namn; p[i].arvd = true; }
    let forra = null;
    for (const r of p) {
      const samma = r.namn && /^samma/i.test(r.namn);
      const lag = samma ? forra : r.namn && hittaLag(r.namn, LAGAR);
      let res;
      if (!lag) res = { status: 'oklart', info: r.namn ? 'Lagen ”' + r.namn + '” kunde inte identifieras.' : 'Det framgår inte direkt av texten vilken lag som avses.' };
      else {
        forra = { nr: lag.nr };
        res = lagstatus(lag.nr, LAGAR, idag);
        if (lag.felnamn) res = { status: 'fel', info: 'Namn och nummer stämmer inte överens. SFS ' + lag.nr + ' är ' + LAGAR.lagar[lag.nr][0] + '.' + (lag.viaAlias ? ' Lagen med det namnet har SFS ' + lag.viaAlias + '.' : ''), lank: lank(lag.nr) };
        else if (LAGAR.lagar[lag.nr]) res = provaParagraf(lag.nr, r.kap, r.paras, LAGAR, res);
        else if (lag.viaAlias && lag.viaAlias !== lag.nr) res.info += ' Lagen med det namnet har SFS ' + lag.viaAlias + '.';
      }
      ta(r.a, r.b, 'Lagrum', res);
    }
    for (const m of t.matchAll(RE_SFS)) {
      const a = m.index, b = a + m[0].length;
      if (!ledig(a, b) || /[\d\/]$/.test(t.slice(0, a))) continue;
      const nr = m[1] + ':' + m[2];
      const fore = t.slice(Math.max(0, a - 60), a).match(/((?:offentlighets- och sekretess|plan- och bygg|[a-zåäö]*)(?:lagen|balken|förordningen|formen))\s*\($/i);
      const lag = fore ? hittaLag(fore[1] + ' (' + nr + ')', LAGAR) : null;
      let res = lagstatus(nr, LAGAR, idag);
      if (lag && lag.felnamn) res = { status: 'fel', info: 'Namn och nummer stämmer inte överens. SFS ' + nr + ' är ' + LAGAR.lagar[nr][0] + '.' + (lag.viaAlias ? ' Lagen med det namnet har SFS ' + lag.viaAlias + '.' : ''), lank: lank(nr) };
      ta(a, b, 'Författning', res);
    }
    return traffar.sort((x, y) => x.start - y.start);
  }
  rot.Kallkontroll = { kontrollera, ALIAS, expandera, serieKomplett };
})(typeof window !== 'undefined' ? window : globalThis);
