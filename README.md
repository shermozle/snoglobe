# ❄️ The SnoGlobe — Simon, Holly, Louis, Ruby & Foxie

An interactive, slightly chaotic family snow globe. Real cut-out photos of Simon, Holly, Louis, Ruby and Foxie (in a red harness, wearing reindeer antlers) live inside a physics-driven glass snow globe on a mahogany & brass pedestal.

## Run it

Serve the folder over HTTP (recommended so the 📸 snapshot button works):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly also works for everything except PNG snapshot downloads (browsers block canvas export on `file://`). No build step or dependencies required.

## What you can do

- **Shake it!** Click and drag back and forth on the globe, press **Space**, or click the big **SHAKE IT LIKE A POLAROID!** button. On mobile (after enabling **Phone shake**) physical shaking works too.
- **Blizzard-O-Meter** — shake hard enough to fill it to 100% and trigger a **MEGA BLIZZARD / SNOWPOCALYPSE** (flying tennis balls, burgers, beer foam, friendship bracelets and chaos).
- **Poke the family** — click any figurine in the globe (or press `1`–`5`) to make them jump, wobble, say catchphrases and do their signature thing:
  - **Simon** — whistle + flying burgers (*Regurgitator!*)
  - **Holly** — glass clinks + beer foam bubbles
  - **Louis** — solder zaps & sparks
  - **Ruby** — chimes, hearts, stars & a friendship-bracelet halo
  - **Foxie** — barks & launches tennis balls
- **Snow Amount slider** — from *Zero. Bah humbug* to *SNOWPOCALYPSE* (snowflakes settle on the snowdrift and get whipped back up when you shake).
- **Glitter Factor slider** — from *Respectable* to *UNICORN EXPLOSION*, with twinkling 3D-depth metallic sparkles.
- **Liquid & Glitter Colours** — 6 curated palettes + a **Rainbow Rave** mode, or custom liquid tint & glitter colour pickers. The whole room's ambient glow changes to match.
- **Headwear Situation** — Santa hats, reindeer antlers, elf hats, sparkly crowns, or hatless. Foxie can also get her own hat via her `↻ Hat` button.
- **Outfit swaps** — `↻ Outfit` in the cast list swaps Simon (bucket hat & sunglasses!), Holly (pint-laughing mode), Louis (soldering mode) and Ruby (cake mode).
- **Music & Sound** — synthesized Web Audio sound effects and a toggleable Jingle Bells music box. `M` toggles sound FX.
- **📸 Snapshot** — download a PNG of your snow globe.

## Credits & Tech

- Built with vanilla HTML/CSS/Canvas 2D + Web Audio API — zero runtime dependencies.
- Character cut-outs were extracted from the family photos in this repo (background removed, white sticker outline pre-baked for crispness).
