# Portfölj: juridik och teknik

En webbplats med fyra projekt: källkontroll, överklagandetid, praxisbevakning och en essä. Den är byggd i vanlig HTML, CSS och JavaScript, utan ramverk och utan externa anrop från besökarens webbläsare.

**Sidan:** https://babadook28.github.io/portfolio/

## Köra lokalt

Ladda ned koden och dubbelklicka på `index.html`. Ett register följer med, så verktygen fungerar direkt.

## Så publiceras sidan

`.github/workflows/uppdatera.yml` hämtar ny data varje vardag, kontrollerar den och publicerar sidan på GitHub Pages. Klarar ny data inte kontrollen används förra dagens. När bara koden ändras publiceras sidan direkt, utan ny hämtning. Det går också att starta för hand under **Actions → Uppdatera data och publicera → Run workflow**.

## Hämta all data på egen dator

```
python3 skript/hamta_data.py
```

Skriptet hämtar hela lagregistret och hela referatregistret. Det skriver inget om svaren ser ofullständiga ut.

## Filer

| Fil | Innehåll |
|---|---|
| `index.html`, `stil.css` | Text, utseende och animationer |
| `js/kallkontroll.js` | Hittar hänvisningar och slår upp dem |
| `js/tid.js` | Överklagandetiden, en regel per lagrum |
| `js/app.js` | Kopplar ihop sidan med verktygen |
| `skript/hamta_data.py` | Hämtar öppna data och skapar `data/` |
| `tester/` | `test.js` provar reglerna mot en fast kopia av registren, `test_data.js` kontrollerar aktuell data och `test_hamtning.py` provar hämtningen |

## Designval

- **Regler i stället för AI.** Samma text ger alltid samma besked.
- **”Kan inte avgöras” är ett giltigt svar.** Domstolsverkets register är ofullständigt för vissa serier och år. Verktyget säger bara ”Hittades inte” när nummerserien är obruten.
- **Texten lämnar inte webbläsaren.** All kontroll sker lokalt.
- **Data hämtas i förväg.** Domstolsverkets API tillåter inte anrop från andra webbplatser, så ett skript hämtar data och sparar den bredvid sidan.

## Källor

Sveriges riksdag (data.riksdagen.se) och Domstolsverket (rattspraxis.etjanst.domstol.se). Typsnitten EB Garamond och Source Sans 3 används enligt SIL Open Font License, se `fonts/LICENS.txt`.

Byggt med hjälp av AI-verktyget Claude.
