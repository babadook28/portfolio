#!/usr/bin/env python3
"""Hämtar öppna data från riksdagen och Domstolsverket och skriver data/*.js.

Kör:  python3 skript/hamta_data.py
Bara standardbiblioteket behövs. Skriptet skriver inget om svaren ser ofullständiga ut.
"""
import datetime, json, os, re, sys, time, urllib.request

ROT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
RIKSDAGEN = os.environ.get("RIKSDAGEN", "https://data.riksdagen.se")
DOMSTOL = os.environ.get("DOMSTOL", "https://rattspraxis.etjanst.domstol.se")
PAUS = float(os.environ.get("PAUS", "0.2"))
IDAG = datetime.date.today()

# Lagar vars kapitel och paragrafer indexeras. Lägg till fler SFS-nummer vid behov.
INDEXERA = """1970:994 1972:207 1915:218 1990:931 2022:260 1985:716 1942:740 1962:700 1974:152 1949:105 1991:1469
2017:900 1971:291 1971:289 2009:400 2017:725 2016:1145 2025:400 2001:453 1990:52 1988:870 1993:387 2010:110 1999:1229
2011:1244 2023:200 2005:551 1987:672 1982:80 1976:580 2008:567 1977:1160 1960:729 2010:1877 2008:486 1994:1512 1998:808
2010:900 2005:716 1998:488 2018:218 1999:116 1987:230 1958:637 1949:381 2010:1932 1930:173 1996:242 1936:81 1991:980
2007:528 2023:560 1970:988 1986:223 1998:204 1989:253""".split()

TYP = {"PREJUDIKAT": "prejudikat", "VAGLEDANDE_MEN_EJ_PREJUDICERANDE": "vägledande", "PROVNINGSTILLSTAND": "prövningstillstånd"}
ANTAL_AVGORANDEN = 400


def hamta(url):
    for forsok in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "portfolio-datahamtning/1.0"})
            with urllib.request.urlopen(req, timeout=60) as svar:
                text = svar.read().decode("utf-8", "replace")
            time.sleep(PAUS)
            return text
        except Exception as fel:
            if forsok == 3:
                raise RuntimeError(f"Kunde inte hämta {url}: {fel}")
            time.sleep(3 * (forsok + 1))


# ---------- Lagar ----------

def lagregister():
    """Alla grundförfattningar, år för år. (Listan ger högst 10 000 träffar per sökning.)"""
    lagar = {}
    for ar in range(1680, IDAG.year + 1):
        sida = 1
        while True:
            lista = json.loads(hamta(f"{RIKSDAGEN}/dokumentlista/?doktyp=sfs&rm={ar}&utformat=json&sz=200&p={sida}"))["dokumentlista"]
            dok = lista.get("dokument") or []
            for d in dok:
                status = (d.get("sokdata") or {}).get("statusrad") or ""
                andrad = re.search(r"SFS (\d{4}:\d+)", d.get("undertitel") or "")
                lagar[d["beteckning"]] = [d["titel"].strip(), andrad.group(1) if andrad else "", "ja" if "upphävd" in status.lower() else "", None, ""]
            if sida >= int(lista.get("@sidor") or 0) or not dok:
                break
            sida += 1
    return lagar


def intervall(paragrafer):
    """['1','2','3','3a'] -> '1-3,3a'"""
    ut, i = [], 0
    while i < len(paragrafer):
        j = i
        while j + 1 < len(paragrafer) and paragrafer[j].isdigit() and paragrafer[j + 1].isdigit() and int(paragrafer[j + 1]) == int(paragrafer[j]) + 1:
            j += 1
        ut.append(f"{paragrafer[i]}-{paragrafer[j]}" if j > i + 1 else ",".join(paragrafer[i:j + 1]))
        i = j + 1
    return ",".join(ut)


def tolka_lag(text):
    """Läser ut kapitel och paragrafer ur lagtexten. Returnerar (paragrafer, upphävda, upphävd_datum)."""
    text = text.replace("\r", "")
    upphavd = re.search(r"^Upphävd:\s*(\d{4}-\d\d-\d\d)", text[:2000], re.M)
    rader = re.split(r"\n\s*Övergångsbestämmelser\s*\n", text)[0].split("\n")
    kap, sist, kapitel, borta, forra = "", 0, {}, [], ""
    for rad in rader:
        l = rad.strip()
        fri = not forra or bool(re.fullmatch(r"/.*/", forra))      # tom rad eller redaktionell not före
        forra = l
        m = re.match(r"(\d+)\s?([a-z])?\s?kap\.?(?:\s+(.*))?$", l, re.I)
        if m and fri and not re.match(r"[a-zåäö\d(,]", m.group(3) or ""):
            kap, sist = m.group(1) + (m.group(2) or "").lower(), 0
            continue
        m = re.match(r"(\d+)\s?([a-z])?\s?§(?!§)\s*(.*)$", l)
        if not m:
            continue
        nr, bokstav, rest = int(m.group(1)), m.group(2) or "", m.group(3)
        naturlig = nr == sist + 1 or (nr == sist and bokstav)
        if fri or (naturlig and re.match(r"[A-ZÅÄÖ/]", rest)):
            sist, pid = nr, f"{nr}{bokstav}"
            lista = kapitel.setdefault(kap, [])
            if pid not in lista:
                lista.append(pid)
            if re.match(r"(/.*?/\s*)*(Paragrafen )?har upphävts", rest, re.I):
                ref = f"{kap}:{pid}" if kap else pid
                if ref not in borta:
                    borta.append(ref)
    if "" in kapitel and len(kapitel) > 1:                          # paragrafer före första kapitelrubriken
        kapitel.pop("")
    return ";".join((k + ":" if k else "") + intervall(v) for k, v in kapitel.items()), ",".join(borta), upphavd.group(1) if upphavd else ""


# ---------- Rättspraxis ----------

SERIER = [
    (r"NJA (\d{4}) s\. ?(\d+)$", lambda m: ("NJA s", m[1], m[2])),
    (r"(NJA|RH|MÖD|MIG|MD|PMÖD|RK) ?(\d{4}):(\d+)$", lambda m: (m[1], m[2], m[3])),
    (r"AD (\d{4}) nr\.? ?(\d+)$", lambda m: ("AD", m[1], m[2])),
    (r"(HFD|RÅ) (\d{4}) (ref|not)\.? ?(\d+)$", lambda m: (f"{m[1]} {m[3].lower()}", m[2], m[4])),
]


def talintervall(tal):
    tal, ut, i = sorted(set(tal)), [], 0
    while i < len(tal):
        j = i
        while j + 1 < len(tal) and tal[j + 1] == tal[j] + 1:
            j += 1
        ut.append(f"{tal[i]}-{tal[j]}" if j > i else str(tal[i]))
        i = j + 1
    return ",".join(ut)


def rattspraxis():
    serier, senaste, sedda, sida, antal = {}, [], set(), 0, 0
    while True:
        poster = json.loads(hamta(f"{DOMSTOL}/api/v1/publiceringar?page={sida}&pagesize=100"))
        if not poster:
            break
        antal += len(poster)
        for p in poster:
            for ref in p.get("referatNummerLista") or []:
                for monster, dela in SERIER:
                    m = re.match(monster, ref.strip(), re.I)
                    if m:
                        serie, ar, nr = dela(m)
                        serier.setdefault(serie, {}).setdefault(int(ar), []).append(int(nr))
                        break
            typ = TYP.get(p.get("typ"))
            nyckel = (tuple(p.get("malNummerLista") or []), p.get("typ"), (p.get("sammanfattning") or "").strip())
            if typ and len(senaste) < ANTAL_AVGORANDEN and nyckel not in sedda:
                sedda.add(nyckel)
                senaste.append({
                    "id": p["gruppKorrelationsnummer"], "domstol": p["domstol"]["domstolKod"], "typ": typ, "datum": p["avgorandedatum"],
                    "namn": re.sub(r"[”“\"]", "", p.get("benamning") or "").strip(), "mal": ", ".join(p.get("malNummerLista") or []),
                    "referat": ", ".join(p.get("referatNummerLista") or []), "text": re.sub(r"\s+", " ", p.get("sammanfattning") or "").strip(),
                    "omrade": ", ".join(p.get("rattsomradeLista") or []), "nyckelord": (p.get("nyckelordLista") or [])[:6],
                    "lagar": sorted({l["sfsNummer"] for l in p.get("lagrumLista") or [] if l.get("sfsNummer")}),
                })
        sida += 1
    senaste.sort(key=lambda p: p["datum"], reverse=True)
    return {s: {a: talintervall(n) for a, n in sorted(v.items())} for s, v in serier.items()}, senaste, antal


# ---------- Skriv ----------

def skriv(fil, namn, innehall, kommentar):
    data = json.dumps({"hamtad": IDAG.isoformat(), "komplett": True, **innehall}, ensure_ascii=False, separators=(",", ":"))
    data = data.replace("</", "<\\/").replace("\u2028", " ").replace("\u2029", " ")
    with open(os.path.join(ROT, fil), "w", encoding="utf-8") as f:
        f.write(f"// {kommentar} Skapad av skript/hamta_data.py.\nwindow.{namn} = {data};\n")


def main():
    minst = int(os.environ.get("MINST", "10000"))
    print("Hämtar lagregistret ...", flush=True)
    lagar = lagregister()
    print(f"  {len(lagar)} författningar")
    for nr in INDEXERA:
        if nr not in lagar:
            print(f"  varning: {nr} saknas i registret")
            continue
        paragrafer, borta, upphavd = tolka_lag(hamta(f"{RIKSDAGEN}/dokument/sfs-{nr.replace(':', '-')}.text"))
        lagar[nr][3], lagar[nr][4] = paragrafer or None, borta
        if upphavd:
            lagar[nr][2] = upphavd
    print("Hämtar rättspraxis ...", flush=True)
    serier, senaste, antal = rattspraxis()
    print(f"  {antal} publiceringar, {len(senaste)} i bevakningen")
    if len(lagar) < minst or antal < minst or not senaste:
        sys.exit("Svaren ser ofullständiga ut. Inga filer har ändrats.")
    skriv("lagar.js", "LAGAR", {"lagar": lagar}, "Källa: Sveriges riksdag, öppna data (data.riksdagen.se).")
    skriv("rattsfall.js", "RATTSFALL", {"serier": serier}, "Källa: Domstolsverket, öppna data (rattspraxis.etjanst.domstol.se).")
    skriv("avgoranden.js", "AVGORANDEN", {"poster": senaste}, "Källa: Domstolsverket, öppna data (rattspraxis.etjanst.domstol.se).")
    print("Klart.")


if __name__ == "__main__":
    main()
