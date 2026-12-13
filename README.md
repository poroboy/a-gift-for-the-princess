# A Gift for the Princess

A small illustrated storybook made as a birthday gift: a sealed book, a nine-page story about a little knight, and a cake with candles to blow out at the end.

Static site, no build step — served by GitHub Pages from the repository root.

## Run locally

```bash
python -m http.server 5173
```

Then open http://localhost:5173. Add `?dev` for motion controls, `#p0`–`#p8` to jump to a page, `#finale` for the cake, or `#letter` for the sealed voice message.

The letter plays `assets/letter.mp3` on tap. The Thai caption times in `finale.js` follow this recording. Publishing this version makes the recording and captions accessible to visitors.

## Files

- `index.html` — the story pages (text, scenes, poses are in `PAGES` / `SCENES`)
- `intro.js`, `intro.css` — the sealed storybook opening
- `finale.js`, `finale.css` — gift, cake, wish, candles, closing (words in `TEXT`)
- `assets/characters/` — knight poses (transparent WebP) + `manifest.json`
- `assets/scenes/` — background paintings
- `tools/cutout_sheet.py` — cut poses out of a cream-paper pose sheet
- `tools/prepare_bg.py` — resize a background painting to WebP

## 3D cake

The site loads the story props from `cake.js` and the cake from `studio-cake.js`. The cake uses 33 Cycles renders in `assets/studio-cake/` so visitors can drag to turn it without running a full render on their device. The angle locks when the first flame goes out. `assets/cake.webp` is the still frame shown first.

The book, gift and envelope source is in `tools/props.mjs`. The editable cake scene is in `Princess Lin - Studio.blend` in `tools/`. To rebuild the props bundle, run these commands from the project root with Node.js installed.

```bash
npm install --no-save --no-package-lock three@0.174.0 esbuild@0.25.12
node tools/build-cake.cjs
```

The plaque reads “Happy Birthday Princess Lin”. When changing the cake camera or candle positions, update the wick positions in `studio-cake.js` and `finale.js` from the front view.

## Animated book, present and letter

The same Three.js bundle includes `tools/props.mjs`. The book, gift and envelope share one renderer. Their illustrated versions remain available as a fallback. Use the cake build command above after editing either module.

## Music

`music.js` synthesizes an original 24-bar waltz using Web Audio. Music starts on page load if allowed, or on the first interaction. The music button at the top right controls only the backing track. Voice playback lowers the music by 12 dB. The score runs locally and uses no external audio service.
