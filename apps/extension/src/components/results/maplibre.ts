import * as maplibre from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

// MapLibre 6 can't find its worker from inside a bundle, so it is told where
// Vite emitted it. Pass this to every <Map mapLib>. The worker ships as an
// extension file, so it loads under the default 'self' worker-src.
maplibre.setWorkerUrl(workerUrl)

export const mapLib = maplibre
