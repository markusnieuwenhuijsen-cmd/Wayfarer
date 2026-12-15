# Wayfarer: analyse en implementatieplan

## 1. Analyse van de bestaande game (v1, één `index.html`)

| Onderdeel | Aanwezig in v1 | Beslissing |
|---|---|---|
| Kaart | Leaflet + OpenStreetMap, perkament- en nachtfilter, centreerknop | Behouden (`js/world/map.js`) |
| GPS | `watchPosition`, nauwkeurigheidsfilter, snelheidsfilter, jitterfilter, demo-modus | Behouden en aangescherpt: teleport-detectie, max. afstand per minuut, accuspaarzame timers |
| Plekken | Overpass API → shrine / forest / lake / trader / ruins, cache 24 uur, procedurele aanvulling | Behouden; in Phase 2 gekoppeld aan biomes en meer POI-types |
| Spawns | Deterministisch per gridcel en per venster van 10 minuten, terrein- en nachtgevoelig | Algoritme behouden; gewichten verhuisd naar een datatabel |
| Combat | Aanval / special / item / vluchten | **Vervangen** door Intent & Momentum Combat |
| Items | Materialen, drankjes, 4 craftbare items in 3 slots | **Vervangen** door 11 slots, rarities en affixes |
| Progressie | Levels zonder cap, dagopdrachten, bestiarium | Levelcap 30, attribuutpunten, XP uit meerdere bronnen |
| Opslag | `localStorage`, één sleutel | Versies, checksum, backup, migratie van v1, herstel midden in een gevecht |

## 2. Architectuur

Losse JavaScript-bestanden zonder build-stap: de game draait op elke statische host. Alles hangt aan één namespace, `WF`.

```
index.html        schil en laadvolgorde
css/game.css      art direction
js/core/          namespace, hulpfuncties, seeded random
js/data/          ALLE content: config, stats, statussen, classes, abilities,
                  wapens/items/affixes/epics, monsters, loot, spawns, art
js/engine/        regels zonder DOM: character, items/loot, combat, save
js/ui/            schermen: HUD, hero, pack, combat, dialogen
js/world/         kaart, GPS, plekken, spawns, exploratie
js/main.js        opstarten
tests/            Node-tests en balanssimulatie
```

Afspraken:
- **De engine raakt de DOM nooit aan.** Daardoor is hij testbaar in Node en later herbruikbaar op een server (multiplayer, anti-cheat).
- **Content is data.** Een nieuw monster, ability, item, status of affix is één regel in `js/data`. Gedrag dat code nodig heeft (een epic passive, een nieuw effecttype) zit in een kleine registry op id.
- **Gevechtsstatus is platte JSON** en wordt na elke ronde opgeslagen. Wie de app sluit, gaat verder waar hij was.
- Haakjes voor later: veld `subclass` op het character, `tier`/`family` op monsters, uitbreidbare rarity-tabel.

## 3. Fasering

### Phase 1: Core RPG, opgeleverd
1. Vijf classes (Guardian, Ranger, Arcanist, Rogue, Warden): attributen, groei, wapen- en armourregels, startuitrusting, 5 abilities + 1 Momentum-finisher per class, vrijgespeeld op level 1, 1, 3, 5 en 8.
2. Dertien statistieken, afgeleid van attributen, level, uitrusting en statussen, plus 2 vrije attribuutpunten per level.
3. Intent & Momentum Combat: zichtbare (soms deels verborgen) intents, 3 stances (één keer per beurt te wisselen), 7 acties, Momentum 0–5, cooldowns, 8 status effects plus Shield, Fortified, Stealth en Resolve, bescherming tegen stun-locks, weaknesses en resistances.
4. Vijf monsterfamilies met eigen mechanics, 22 monsters, tiers normal / elite / boss.
5. Uitrusting: 11 slots, 12 wapentypes met eigen eigenschappen, 3 armourgewichten, 4 rarities, base items + rarity modifier + affixes, de voorbeelditems uit je document en 6 epics met een unieke passive.
6. Inventory (40 plekken), trader met dagaanbod, in- en verkoop, loot tables per familie, drop rates per levelband.
7. Progressie tot level 30; XP uit gevechten, opdrachten, nieuw terrein, ontdekte plekken, verzamelen en brouwen.
8. Opslag v2 met backup en herstel midden in een gevecht.
9. Tests: 18 regeltests en een balanssimulatie (alle classes × alle monsters × tiers × levels).

### Phase 2: World Expansion
Opgeleverd:
- **Fog of war** (`js/world/fog.js`): de kaart is bedekt met gearceerde mist die verdwijnt waar je loopt (cellen van ~30 m, straal 90 m, 140 m op het platteland). Plekken in de mist tonen een “?” tot je dichtbij bent. Mijlpalen bij 50, 150, 400, 1000, 2500 en 6000 verkende gebieden geven goud, drankjes en XP. Aan/uit in het menu.
- **Biomes** (`js/data/biomes.js`, `js/world/biome.js`): Green Marches, Elderwoods, Hollow Marshes en Ashen Lands. Per gebied van ~275 m bepaald uit de echte kaart (bos/park, water/moeras, industrie/spoor/begraafplaats, akkers); waar het landschap onduidelijk is kiest het rijk met een vaste kans, in vlekken van ~800 m, zodat ook spelers in de stad of op het platteland alle biomes tegenkomen. Elk biome heeft eigen monsters, grondstoffen (Healing Mushrooms, Bloodroot, Coal), extra buit, een kleurtint op de kaart en een eigen dungeonboss (Mountain Giant, Elder Treant, Swamp Hydra, Ancient Drake). In de Ashen Lands lopen ondoden ook overdag. Drie nieuwe recepten.

Nog te doen:
- Iron Peaks (rots, groeves, mijnen), met terugval voor landen zonder bergen.
Biomes (Green Marches, Elderwoods, Iron Peaks, Hollow Marshes, Ashen Lands) op basis van OSM-landgebruik, met terugval zodat iedereen alle biomes kan bereiken; settlements, mines, watchtowers; fog of war en een persoonlijke wereldkaart; verzamelpunten; verborgen schatten en random encounters.

### Phase 3: Advanced Gameplay
Professions (Mining, Woodcutting, Herbalism, Smithing, Alchemy) met eigen levels; equipment craften; dungeons met meerdere kamers; world bosses; questketens.

Nog niet gepland: Legendary/Mythic, subclasses, PvP, guilds, raids, kingdoms, mounts, pets, auction house, seasons.

## 4. Combatregels (naslag)

Volgorde per ronde:
1. De vijand toont zijn intent.
2. De speler kiest eventueel een andere stance (één keer per beurt) en daarna één actie.
3. Een **Quick Attack** gaat vóór de actie van de speler, al het andere erna.
4. Einde ronde: damage en heal over time, durations en cooldowns tellen af, stamina en mana herstellen een beetje.

| Intent | Goede reactie | Momentum |
|---|---|---|
| Heavy Attack | Dodge (+20% kans) of Block | +2 bij succes |
| Quick Attack | Block (dodgen is 15% moeilijker) | +1 |
| Defensive Stance | Guard-breaker, of Recover / buffs zetten (spells worden maar 30% afgezwakt) | +1 voor breken, +1 voor Recover |
| Spell Casting | Interrupt; blokkeren houdt maar 25% tegen | +2 voor interrupten |
| Healing | Interrupt; Poison halveert genezing | +2 |
| Preparing Special | Hard raken (vijand krijgt +25% schade) of interrupten | +2 voor interrupten |

Defensive stance geeft +1 Momentum op elke geslaagde block of dodge. Een weakness raken geeft +1. Een finisher kost 3 Momentum.

Anti stun-lock: als Stunned of Frozen afloopt, krijgt het doelwit 2 rondes **Resolve** (immuun voor beide). Bosses hebben de helft van de kans om gestund te worden.

## 5. Testresultaten Phase 1

Balanssimulatie (`node tests/sim.js 40`), met een simpele AI-speler en uitrusting die past bij het level:

| Tier | Gemiddeld aantal rondes | Winst | Doel (± 7 s per ronde) |
|---|---|---|---|
| Normal | 2,5–4,8 | 100% | 20–45 s ✓ |
| Elite (vanaf level 6) | 6,5–12,6 | 99–100% | 1–2 min ✓ |
| Boss (vanaf level 6) | 11–20 | 90–100% | 2–5 min ✓ |

- De Warden is het traagst maar houdt de meeste health over: het bedoelde “duurzame” profiel.
- Ranger en Rogue hebben het zwaarst tegen bosses onder level 6; daarom raden de ruins level 6 aan.
- Tactiek doet ertoe: Rangers en Rogues hebben het moeilijk tegen Skeletons (die resist pierce), en de Stone Guardian is taai, behalve voor stompe wapens en storm-magie.

Regeltests (`node tests/engine-tests.js`): 18/18, onder meer Momentum voor blocks, dodges en interrupts, Quick Attacks eerst, guards breken, cooldowns, Resolve, immuniteiten, two-handed wapens, rarities, geen epics vóór level 11, opslag met backup na corruptie, migratie van v1, en een gevecht dat een herstart overleeft.

Browsertest (Playwright, 390×844 en 360×640): karakter maken, kaart, monster aantikken, gevecht met stances, info-modus, herladen midden in een gevecht, overwinning, inventory, vergelijken, hero-scherm, trader, kerker met boss, verlies. Geen JavaScript-fouten.


## Update: klasse volgt uit je wapen (paper doll)
- Geen klassenkeuze meer bij de start. Je begint als **Wanderer** in shirt en broek, met uiterlijk (huid, haar, kapsel, baard).
- Je klasse volgt uit het wapen in je hand (`WF.CALLING` in `js/data/classes.js`): zwaard/bijl/knots/hamer/schild → Guardian, boog/kruisboog → Ranger, staf/toverstok → Arcanist, dolk → Rogue, totem (nieuw) → Warden, geen wapen → Wanderer.
- Iedereen mag alles dragen; de attributen van de klasse gelden zolang je dat wapen draagt, je eigen punten blijven.
- `js/data/doll.js`: gelaagd model met een eigen look voor elk harnastype × slot, mantel, amulet, kroon, alle 13 wapentypes, schilden per niveau, randkleur per zeldzaamheid en gloed per element.
- Save v3: oude Wardens krijgen een Oak Totem.

## Update: zelf je klasse vormen
- Iedereen start met een **Rusty Sword** (Guardian-school). Andere wapens verdien je met **calling quests** (`js/data/quests.js`): staf (6 monsters), boog (4 bandieten/goblins), dolk (level 3, 5 humanoids), totem (level 4, 6 beesten). Pas daarna vallen die wapens ook als buit.
- Attributen: voor iedereen gelijk (`CONFIG.hero`), 6 punten bij de start en 3 per level die je zelf verdeelt.
- Skills: 1 skillpunt per level (en 1 bij de start). Per school 7 skills + finisher, met levelgrenzen 1, 1, 3, 5, 8, 12 en 18 (finisher 3). Nieuw: twee sterke skills per school op level 12 en 18. Je kunt alleen de skills van het wapen in je hand gebruiken.
- Retrain: alle punten terug voor 25 goud × level.
- Save v4: bestaande helden krijgen al hun punten terug; callings van wapens die ze al hebben, blijven open.
- Balans (sim, verstandige verdeling): normaal 3–6 rondes (level 1–10) tot 2–3,5 (level 20–30); elite 5–15; boss 10–30.

## Update: een levende wereld (Phase 2)
- **Iron Peaks** (5e biome): steengroeves, kale rots en winkel- en stadscentra (`landuse=retail/commercial`). Nieuw: Rust Golem, Crag Bat; boss Mountain Giant. De Green Marches krijgen een eigen boss: de Bandit Warlord. Nieuwe materialen: Iron Ore, Rough Gem.
- **Nieuwe plekken** (`js/world/places.js`):
  - **Village Inn** (cafés, hotels, buurthuizen, dorpen): rusten, geruchten die een verborgen schat markeren, prikbord met dagelijkse bounty, handel.
  - **Old Mine** (groeves, mijnschachten, grotten): erts, kolen, edelstenen; 30% kans op een monster.
  - **Watchtower** (torens, watertorens, vuurtorens, molens, kastelen): onthult 350 m fog of war en markeert schatten.
- **Verborgen schatten** (`js/world/treasure.js`): elke dag nieuwe caches, alleen in gebied dat nog in de fog of war ligt. Ze glinsteren als je dichtbij komt; 12% kans op een bewaker.
- **Leven op de kaart** (`js/world/life.js`): monsters zwerven rond hun hol; jagers (beesten, mensachtigen, ondoden, elites) komen op je af binnen 70 m ("!"). Een rondreizende karavaan met zeldzame waren in ongeveer de helft van de halve uren. Sfeerdeeltjes per biome en dag/nacht; uit bij "minder beweging".
- **Kerkertochten** (`js/world/delve.js`): ruïnes hebben 4 kamers met elk 2 deuren (gevecht, elite, schat of mimic, val, schrijn) en dan de boss. Je kunt tussen kamers vertrekken; na herladen ga je verder waar je was.

## Update: skill ranks
- Every skill goes up to rank 5 (mastery), 1 skill point per rank (`js/engine/skills.js`).
- Rank 2: +15% power. Rank 3: +30% power and cooldown −1 (or −25% cost). Rank 4: +45% power and −15% cost. Rank 5: +60% power, and effects last 1 round longer and land more often.
- Ranks open soon after the skill: unlock level +1, +2, +4 and +6. A level-1 skill can be mastered by level 7.
- Balance (sim): "focus" (master your main attack first) wins normal fights 15–50% faster around level 5. "Flat" (many skills at rank 1) is safer against early bosses. From level 10 both builds win 95–100% of boss fights.

## Update: makkelijkere vijanden, sneller herstel
- Creature-levels liggen tussen 4 lager en 2 hoger dan jij (`CONFIG.world.levelSpread`), het vaakst 1–2 lager. Elites: −1 tot +1. Oefenvijand: 0 tot 3 lager.
- Het level-label kleurt mee: grijs (veel lager), groen (lager), wit (gelijk), oranje (+1), rood (+2).
- Vijanden zijn zwakker: normaal HP ×1,0 (was ×1,15) en schade ×0,88; elite HP ×3,0 en schade ×1,15; boss HP ×4,4 en schade ×1,0; groei per level iets lager.
- Herstel: na elke overwinning +12% HP; buiten gevechten om de 30 seconden 6% HP, 10% stamina en 8% mana (was 2/4/3%).

## Update: app, back-up, gids, smid, geluid, daden
- **Back-up:** Menu → Backup schrijft een `.wayfarer`-bestand (op een telefoon via het deelmenu) en zet het terug na controle van de checksum. De game vraagt de browser om de opslag niet op te ruimen (persistent storage). Opgelost: na terugzetten of "Start a new game" overschreef de automatische opslag bij het herladen het resultaat.
- **App:** manifest, iconen en een service worker. Eigen bestanden: eerst netwerk, met de cache als terugval. Bibliotheken en lettertypen: eerst cache. Kaartdata wordt nooit gecachet. Installeerknop in het Menu, met uitleg voor iPhone.
- **First Steps** (`js/ui/guide.js`): 6 stappen met kleine beloningen; overslaan kan. Helden van level 4 of hoger slaan hem automatisch over.
- **Smid** (`js/engine/smith.js`), te vinden in elk dorp en bij elke trader:
  - Upgrade: +1 item level, tot jouw level + 2. Kost erts, schroot en goud.
  - Reforge: nieuwe bonussen. Kost een edelsteen en goud.
  - Salvage: geeft schroot, erts en soms edelstenen of arcane shards.
- **Geluid en trillen** (`js/ui/sound.js`): zelf opgewekte geluidseffecten, aan of uit per apparaat.
- **Daden** (`js/engine/deeds.js`): 32 doelen in 4 categorieën met beloningen; ze staan op het Hero-scherm, met een melding als er een klaar is.

## Update: hoofdverhaal en wereldevents
- **The Hollow Crown** (`js/engine/story.js`): 6 hoofdstukken. Ze voeren je langs schrijn, gevechten, ondoden, biomes, herberg, toren, schat, mijn, kerker, elites, bounties en bosses. Per hoofdstuk tellen alleen nieuwe daden. Beloningen: goud, edelstenen, een zeldzaam wapen van je klasse en tot slot de Crown of the Hollow King.
- **Blood Moon** (`js/world/events.js`): elke zesde nacht. 3× zoveel ondoden, +50% XP en goud, rode kaart.
- **Champions:** in ongeveer 60% van de halve uren loopt er per gebied van ~1 km een champion rond, bijvoorbeeld "Orc Warrior the Grim". Een elite van je level + 1, met een kroon op de kaart, dubbel goud en een gegarandeerd rare item (vanaf level 14 soms epic).
- Quests-tab krijgt een stip als er iets te claimen is.

## Update: gevoel en gemak
- Je held staat in gevechten op het toneel, met al zijn gear. Bij een aanval stapt hij naar voren, bij een treffer flitst hij en bij een ontwijking springt hij weg.
- Rugzak: ▲ bij items die beter zijn dan wat je draagt. Wapens alleen voor je huidige klasse.
- Trader: "All common items" in één keer verkopen.
- Eerste gevecht: 3 tips (intent, acties, momentum en stance). Ervaren helden met meer dan 10 overwinningen slaan ze over.

## Update: monsters en uiterlijk
- **Opnieuw getekend:** Mountain Giant (rotshuid, kristallen, stenen knots), Bandit Warlord (helm met pluim, vachtmantel, slagzwaard), beer en direwolf.
- **Nieuwe monsters:** Bog Toad, Thornling, Ash Hound, Crag Harpy, plus de elites Bog Hag en Elder Stag. In totaal nu 32 soorten.
- **Biome-varianten:** dezelfde soort ziet er per land anders uit, bijvoorbeeld sneeuwwolf, moerasspin, verkoold skelet en ijsbeer (`VAR` in `sprites.js`).
- **Op de kaart:** bewegen per soort (ademen, wiegen, zweven, flakkeren, vliegen met vleugelslag), huppelen tijdens het rondzwerven, een stofwolk bij verschijnen en pulserende aura's. Elites en bosses zijn groter. Dagdieren slapen 's nachts (zzz); val je ze aan, dan kunnen ze de eerste ronde niets doen.
- **Gevechten:**
  - Een geschilderde achtergrond per biome, in de kerker en 's nachts (`js/data/scenes.js`).
  - Vijanden bewegen ook stilstaand, en elke intent is te zien: aanloop met rode gloed, toverkring, blauwe schildgloed, laden.
  - Vonken bij treffers, as bij een overwinning, een aankondiging voor boss, elite en champion.
  - Casters schieten gekleurde bollen; elementen geven een inslag op je held.
- **Statuseffecten zichtbaar:** vlammen, gifbubbels, bloeddruppels, ijsblok, sterren, doelwit, schildbel en groene plusjes.
- **Bosses worden woedend** onder 50% HP: +20% schade en een rode gloed.
- **Bestiarium:** tik op een monster voor een pagina met verhaal, waar het leeft, zwaktes, aanvallen en varianten.
- **Roedels:** wolven, goblins, bandieten, skeletten, vleermuizen, ash hounds, spinnen en padden lopen soms in groepjes van 2–3, elk 1 level lager. Je bevecht ze na elkaar, en elk laat eigen buit vallen.
- **Jouw aanvallen per wapen:** pijlen bij bogen, bollen bij staf, toverstok en totem, een snijboog bij zwaarden en bijlen, een schokgolf bij hamers en knotsen.
- **Nacht:** een warm lantaarnlicht rond je held.
- **Geluid:** elk monster heeft een stem (grommen, krijsen, jammeren, grommen van mensachtigen, brullen, zoemen). Een boss brult als hij woedend wordt.
- **Buit:** items vallen na elkaar binnen. Rare en epic gloeien en glinsteren.

## Update: mooier, mooier, mooist (alleen uiterlijk)
- Gevecht: ademende figuren, terugdeinzen met witte flits, sterven als afbrokkelende as met een zieltje, aanloop en doorzwaai bij aanvallen, weer per land (bladeren, sneeuw, vonken, vuurvliegjes, stof), rode rand bij weinig leven.
- Overwinning: kaart met kroon en stralen, optellende beloningen, omdraaiende buitkaartjes in zeldzaamheidskleur; XP en goud stijgen op boven je held op de kaart.
- Modellen: nieuwe tekeningen voor alle plekken, wolf, boar, golems, skeletten, spin, trol; gekleurde item-art voor alle uitrusting; glazen flesjes per drankje; glans en twinkeling op zeldzame gear.
- Kaart: bomen, riet, rotsen, golfjes en graspollen in de juiste gebieden, dag/nacht-kleuren op de echte klok, wolkenrand, voetstappen, inktwas-mist met zachte rand, levende plekken (lantaarns, rook).
- Menu's: geschilderde banners op plek-, monster-, bestiarium- en landkaarten, perkamentrol voor het verhaal, medaillons voor skills en daden, icoontjes in alle kopjes en gevechtsmenu's, schakelaars in het menu, laadscherm en levende openingsplaat.
- Fix: luchten in gevechten bleven donker nadat een banner was getoond (dubbele verloop-id's).
