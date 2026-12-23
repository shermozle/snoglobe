# ❄️ The SnoGlobe — Foxie & The Humans

**Live on GitHub Pages:** https://shermozle.github.io/snoglobe/

An interactive, slightly chaotic family snow globe for **Simon, Holly, Louis, Ruby and Foxie** (*"The Rumbleskins wish you a merry xmas and a great 2027"*). Real cut-out photos of everyone live inside a physics-driven glass snow globe on a mahogany & brass pedestal.

## Run it

Open the GitHub Pages link above, or serve this folder locally:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly also works for everything except PNG snapshot downloads (browsers block canvas export on `file://`). No build step or runtime dependencies.

## What you can do

- **Shake it!** Click and drag back and forth on the globe, press **Space**, or click the big **SHAKE IT LIKE A POLAROID!** button. On mobile (after enabling **Phone shake**) physical shaking works too.
- **Blizzard-O-Meter** — shake hard enough to reach 100% and trigger a **MEGA BLIZZARD / SNOWPOCALYPSE** (flying tennis balls, burgers, beer foam, friendship bracelets and chaos).
- **Poke the family** — click any figurine in the globe (or press `1`–`5`):
  - **Simon** — whistle + flying burgers (*Regurgitator!*)
  - **Holly** — glass clinks + beer foam bubbles
  - **Louis** — solder zaps & sparks
  - **Ruby** — chimes, hearts, stars & a friendship-bracelet halo
  - **Foxie** — barks & launches tennis balls
- **Snow Amount slider** — from *Zero. Bah humbug* to *SNOWPOCALYPSE*.
- **Glitter Factor slider** — from *Respectable* to *UNICORN EXPLOSION*.
- **Liquid & Glitter Colours** — 6 curated palettes + **Rainbow Rave**, or custom liquid tint & glitter colour pickers.
- **Headwear Situation** — Santa hats, reindeer antlers, elf hats, crowns, or hatless.
- **Outfit swaps** — `↻ Outfit` swaps Simon (bucket hat & sunglasses), Holly (pint-laughing), Louis (soldering) and Ruby (cake). Foxie has her own `↻ Hat` button.
- **🎵 Tinkly Xmas tunes** — toggle the music-note button for a synthesized music box (with stereo ping-pong echo and soft accompaniment) that cycles randomly through 8 public domain Christmas carols. Includes a "Now playing" pill with a ⏭ skip-to-next-random-tune button.
- **📸 Snapshot** — download a PNG of your snow globe.
- **About** — top-right of the controls panel (or press `A`) shows the build credit, original prompt and music credits.

## Public domain music sources

Melodies and chord progressions come from public domain / openly dedicated archives and are embedded directly in `carols.js`:

- **[Musikpiraten/public-domain-season-songs](https://github.com/Musikpiraten/public-domain-season-songs)** — released under the **Unlicense** (public domain dedication). Used for Jingle Bells, Silent Night, O Christmas Tree (*O Tannenbaum*), We Wish You a Merry Christmas, O Come All Ye Faithful, Kling Glöckchen and In Dulci Jubilo.
- **Wikimedia Commons** — `File:Deck the Halls.mid`, released under **CC0 1.0** (public domain dedication).

## Tech

- Vanilla HTML / CSS / Canvas 2D / Web Audio API — zero runtime dependencies.
- `carols.js` — public domain carol note & chord arrangements.
- `musicbox.js` — music-box metal-tine FM/additive voice + stereo ping-pong delay, lookahead Web Audio scheduler and shuffle logic.
- `app.js` — snow & glitter physics, character bobble springs, rendering, sound effects and UI.
- `assets/` — WebP cutouts extracted from the family photos in this directory.
