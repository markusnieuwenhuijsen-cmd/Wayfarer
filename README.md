# Wayfarer

A GPS-based fantasy RPG for the browser. Walk through your real streets, fight with **Intent & Momentum Combat**, and collect equipment from Common to Epic.

## Spelen

1. Zet de hele map online op een https-host (GitHub Pages, Netlify, Cloudflare Pages). GPS werkt alleen via https.
2. Open `index.html` op je telefoon en geef toestemming voor je locatie.
3. Zonder GPS start de demo-modus: tik op de kaart om te lopen.

Lokaal testen: `python3 -m http.server` in deze map, daarna `http://localhost:8000`.

## Tests

```
node tests/engine-tests.js     # 18 regeltests
node tests/sim.js 40           # balans: alle classes tegen alle monsters
node tests/sim.js 30 --per-monster --lvl=12
```

## Content toevoegen

Alles staat in `js/data/`; de engine hoeft niet te veranderen.

| Wat | Bestand | Voorbeeld |
|---|---|---|
| Balans, drop rates, ranges | `config.js` | `world.fightRange`, `loot.bands`, `tiers.elite.hp` |
| Statistieken, status effects | `stats.js` | een nieuwe status met `dot`, `taken` of `cc` |
| Classes en abilities | `classes.js` | een ability met `fx: [{ t: 'dmg', m: 1.2 }, { t: 'status', id: 'poison', dur: 3 }]` |
| Wapens, armour, affixes, epics, drankjes | `items.js` | een regel in `NAMED` met `r: 'epic'` en `passive` |
| Monsters, families, spawns, kerker | `monsters.js` | een monster met `moves` en `intent` |
| Silhouetten en iconen | `art.js` | één path in `M` |

Een nieuwe epic passive heeft ook één hook nodig in `js/engine/combat.js` (zoek naar `passives.includes`).

## Structuur

Zie `docs/PLAN.md` voor de architectuur, de combatregels, de fasering en de testresultaten.
