# Store listing images

The screenshots and promo tiles for the Chrome Web Store and Firefox Add-ons
listings, made from the real extension.

- `capture.mjs` loads the built extension into a headless Chromium browser
  (Brave or Chrome), screenshots the popup in a few states by driving its UI,
  then renders each frame of `screens.html` around those captures.
- `screens.html` holds the frames: the headlines, backdrop and layout. Open
  it through the script's output, or edit it and rerun.

## Make them

```sh
npm run build:extension
node apps/extension/store/capture.mjs          # popup captures, then frames
node apps/extension/store/capture.mjs frames   # frames only, after editing screens.html
```

Set `CHROME_PATH` to use a browser the script doesn't find on its own. The
map tiles load from CARTO, so it needs a network connection.

Everything lands in `out/`. The finished store images are committed, so a
change to them shows in review; the raw popup captures are not:

| File                                                                                  | Size        | Use                                    |
| ------------------------------------------------------------------------------------- | ----------- | -------------------------------------- |
| `hero.png`, `swap.png`, `formats.png`, `paste.png`, `private.png`                     | 1280 x 800  | Chrome Web Store screenshots, in order |
| `firefox/tile.png`, `hero.png`, `swap.png`, `formats.png`, `paste.png`, `private.png` | 2400 x 1500 | Firefox Add-ons listing images         |
| `tile.png`                                                                            | 440 x 280   | Chrome small promo tile                |
| `marquee.png`                                                                         | 1400 x 560  | Chrome marquee promo tile              |
| `popup/*.png`                                                                         | 1600 x 1200 | The raw popup captures the frames use  |
