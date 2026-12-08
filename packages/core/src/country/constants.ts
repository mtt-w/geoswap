// Points this close to land count as near it: the 12 nautical mile
// territorial sea. scripts/generateCountryLayers.mjs bakes it into the
// coastal grid.
export const NEARSHORE_KM = 22.224

// When another country turns up within this distance, the answer names it
// too ("United States or Mexico").
export const NEAR_BORDER_KM = 5

// Probes on each of the two rings, at half NEAR_BORDER_KM and at it.
export const NEAR_BORDER_PROBES = 12

// Neighbours named after the answer itself.
export const MAX_NEIGHBOURS = 2

export const KM_PER_DEGREE = 111.32
