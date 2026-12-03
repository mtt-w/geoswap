import * as maplibre from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

// MapLibre 6 can't find its worker from inside a bundle, so it is told where
// Vite emitted it. Pass this to every <Map mapLib>. It stays out of the
// barrel so modules that only need map helpers don't load MapLibre eagerly.
maplibre.setWorkerUrl(workerUrl)

export const mapLib = maplibre
