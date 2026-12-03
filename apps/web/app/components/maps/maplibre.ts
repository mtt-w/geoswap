// The shared MapLibre instance, with its worker set up. It stays out of the
// barrel so modules that only need map helpers don't load MapLibre eagerly.
export { mapLib } from '@geoswap/ui/maps/maplibre'
