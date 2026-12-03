declare module '*.png' {
  const url: string
  export default url
}

// Vite's URL import for MapLibre's worker (see maps/maplibre.ts).
declare module '*?worker&url' {
  const url: string
  export default url
}
