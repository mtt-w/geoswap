# Firefox source code review

GeoSwap is built from this npm workspace with Node.js 22.22.2. The submitted
source archive contains the complete workspace and lockfile needed to reproduce
the Firefox extension build.

From the archive root, run:

```bash
npm ci
npm run build:extension:firefox
```

The unpacked extension is written to
`apps/extension/.output/firefox-mv2/`.
