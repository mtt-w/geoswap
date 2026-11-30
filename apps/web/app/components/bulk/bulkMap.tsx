import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo, useRef, useState, type RefObject } from 'react'
import {
  globeFillZoom,
  MapZoomControls,
  useMobileScrollLock
} from '@/components/maps'
import type { ColorMode } from '@/components/ui'
import {
  bulkPointView,
  mercatorFit,
  spansGlobe,
  sphericalMean,
  type BulkPointCollection,
  type BulkPointFeature,
  type BulkPointProperties
} from '@/lib/bulk/mapPoints'
import { useChakraContext } from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import type {
  ExpressionSpecification,
  GeoJSONSource,
  Map as MapLibreMap
} from 'maplibre-gl'
import Map, {
  Layer,
  Source,
  type MapLayerMouseEvent,
  type MapRef
} from 'react-map-gl/maplibre'

import { PointsDrawer } from './pointsDrawer'
import type { RecordLinkTargets } from './recordLinks'

export interface SelectedBulkPoint extends BulkPointProperties {
  coordinates: [number, number]
}

export interface BulkMapProps {
  colorMode: ColorMode
  // The map's panel, which the points drawer sits inside.
  container: RefObject<HTMLElement | null>
  // The row in focus across the results views.
  focusedRow: number | null
  links: RecordLinkTargets
  onFocusRow: (rowIndex: number | null) => void
  points: BulkPointCollection
  recordName: (rowIndex: number) => string | undefined
}

interface Listing {
  rows: number[]
  total: number
}

// What the camera is showing, so a resize can show it again: every point,
// one point, a group fitted together, or wherever the user moved the map.
type CameraView =
  | { kind: 'overview' }
  | { kind: 'point'; center: [number, number] }
  | { kind: 'fit'; positions: Array<[number, number]> }
  | { kind: 'free' }

const sourceId = 'bulk-results'
const clusterLayerId = 'bulk-clusters'
const pointLayerId = 'bulk-points'
const interactiveLayerIds = [clusterLayerId, pointLayerId]
// Extra room at the top and bottom keeps clusters clear of the zoom controls,
// and of the legend and badges along the bottom.
const fitPadding = { top: 72, bottom: 72, left: 48, right: 48 }
// Points cluster at every zoom the map reaches, so a cluster splits only once
// its points sit apart on screen. Points in one spot stay one cluster with
// their true count however far in you zoom, rather than hiding each other.
const sourceMaxZoom = 24
const clusterMaxZoom = sourceMaxZoom - 1
const clusterRadius = 32
// How near, in pixels, a click must land to pick up a point or cluster.
const hitSlop = 8
// The most points the drawer lists from one click on a big cluster.
const listLimit = 100
// "Zoom to", and a record shown from another view, open at street level.
const pointZoom = 16
const noListing: Listing = { rows: [], total: 0 }
const noPadding = { top: 0, bottom: 0, left: 0, right: 0 }
// The drawer: 20rem wide, inset 1rem, on the right from md; across the
// bottom, up to 60% of the map's height, below it.
const drawerInset = 20 * 16 + 2 * 16
const drawerIsBeside = () => window.matchMedia('(min-width: 48em)').matches

// Camera padding for the open drawer, so the map centres what it shows in
// the part the drawer leaves visible. The globe honours padding, unlike
// easeTo's offset.
const drawerPadding = (map: MapLibreMap) =>
  drawerIsBeside()
    ? { ...noPadding, right: drawerInset }
    : { ...noPadding, bottom: map.getContainer().clientHeight * 0.6 + 16 }

// Points spread across the world would fit as a small globe; the globe at
// least fills the map's height instead, centered where it was.
const fillWithGlobe = (map: MapLibreMap) => {
  const zoom = globeFillZoom(map.getContainer().clientHeight, 0.9)

  if (map.getZoom() < zoom) map.jumpTo({ zoom })
}

const isPointProperties = (
  value: Record<string, unknown> | null
): value is Record<string, unknown> & BulkPointProperties =>
  typeof value?.rowIndex === 'number' &&
  typeof value.interpretation === 'string'

const toSelected = (feature: BulkPointFeature): SelectedBulkPoint => ({
  ...feature.properties,
  coordinates: feature.geometry.coordinates as [number, number]
})

// One clustered GeoJSON source and circle layers: no DOM marker per point, so
// 20,000 results stay cheap. Loaded lazily when the Map tab first opens.
const BulkMap = ({
  colorMode,
  container,
  focusedRow,
  links,
  onFocusRow,
  points,
  recordName
}: BulkMapProps) => {
  const system = useChakraContext()
  const mapRef = useRef<MapRef>(null)
  const [hovering, setHovering] = useState(false)
  // Below lg the page scrolls past the map: two fingers to pan.
  const scrollLock = useMobileScrollLock()
  // The point whose pair is connected by a line, as on the Convert map.
  const [connectedRow, setConnectedRow] = useState<number | null>(null)
  const pointByRow = useMemo(
    () =>
      new globalThis.Map(
        points.features.map((feature) => [feature.properties.rowIndex, feature])
      ),
    [points]
  )
  // Both readings of a record share its source index: a pair.
  const pointsBySource = useMemo(() => {
    const bySource = new globalThis.Map<number, BulkPointFeature[]>()

    for (const feature of points.features) {
      const { sourceIndex } = feature.properties
      if (sourceIndex === undefined) continue
      bySource.set(sourceIndex, [...(bySource.get(sourceIndex) ?? []), feature])
    }

    return bySource
  }, [points])
  // Every point at once: where the map opens, and what zoom to fit shows.
  const overview = useMemo(() => bulkPointView(points), [points])
  const focused = focusedRow === null ? undefined : pointByRow.get(focusedRow)
  // The drawer's points: those at a clicked spot, or the record shown here
  // from another view.
  const [listing, setListing] = useState<Listing>(() =>
    focused ? { rows: [focused.properties.rowIndex], total: 1 } : noListing
  )
  const cameraView = useRef<CameraView>(
    focused
      ? {
          kind: 'point',
          center: focused.geometry.coordinates as [number, number]
        }
      : { kind: 'overview' }
  )
  const listed = useMemo(
    () => listing.rows.flatMap((row) => pointByRow.get(row) ?? []),
    [listing, pointByRow]
  )
  // Only read on mount: a record shown from another view, else every point.
  const [initialViewState] = useState(() => {
    if (focused) {
      const [longitude, latitude] = focused.geometry.coordinates
      return {
        longitude,
        latitude,
        zoom: pointZoom,
        padding: drawerIsBeside()
          ? { ...noPadding, right: drawerInset }
          : noPadding
      }
    }

    if (overview && 'bounds' in overview) {
      return {
        bounds: overview.bounds,
        fitBoundsOptions: { padding: fitPadding, maxZoom: 11 }
      }
    }

    // Zoom 2, not 0: at 0 MapLibre pins the centre to the equator, and its
    // globe then hit-tests clicks against the far side's points. The load
    // handler raises the zoom until the globe fills the map.
    const [longitude, latitude] = overview?.center ?? [0, 20]
    return { longitude, latitude, zoom: 2 }
  })
  const color = (token: string) => system.token(`colors.${token}`)
  const stroke = color(colorMode === 'dark' ? 'gray.900' : 'white')
  const interpretationColor: ExpressionSpecification = [
    'match',
    ['get', 'interpretation'],
    'xy',
    color('blue.500'),
    'yx',
    color('lime.500'),
    color('gray.400')
  ]

  const close = () => {
    setListing(noListing)
    setConnectedRow(null)
    onFocusRow(null)
    mapRef.current?.easeTo({ duration: 300, padding: noPadding })
  }

  const pairOf = (point: SelectedBulkPoint) =>
    point.sourceIndex === undefined
      ? []
      : (pointsBySource.get(point.sourceIndex) ?? []).filter(
          (feature) => feature.properties.rowIndex !== point.rowIndex
        )

  // Fits points in the part of the map beside the drawer. Points far apart,
  // such as a pair's two readings, never shrink the globe below the height
  // of that part.
  const fitPositions = (
    positions: Array<[number, number]>,
    {
      duration = 600,
      maxZoom = pointZoom,
      padding: paddingFor = drawerPadding
    }: {
      duration?: number
      maxZoom?: number
      padding?: (map: MapLibreMap) => typeof noPadding
    } = {}
  ) => {
    const map = mapRef.current?.getMap()
    if (!map) return

    const lngs = positions.map(([lng]) => lng)
    const lats = positions.map(([, lat]) => lat)
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)]
    ]
    const padding = paddingFor(map)
    const { clientHeight, clientWidth } = map.getContainer()
    // The part of the map beside the drawer.
    const visible = {
      width: clientWidth - padding.left - padding.right,
      height: clientHeight - padding.top - padding.bottom
    }
    const globeZoom = globeFillZoom(
      Math.min(visible.width, visible.height),
      0.9
    )

    // Points on far sides of the world: the globe, filling the map, faced
    // toward them, so both sit on its visible side.
    if (spansGlobe(bounds)) {
      map.easeTo({
        center: sphericalMean(positions) ?? map.getCenter(),
        duration,
        padding,
        zoom: globeZoom
      })
      return
    }

    // Otherwise as close as fits them, with room around them, worked out in
    // Mercator rather than from the current view.
    // At least a pixel, so a map squeezed mid-resize still gets a zoom.
    const fit = mercatorFit(positions, {
      width: Math.max(1, visible.width - fitPadding.left - fitPadding.right),
      height: Math.max(1, visible.height - fitPadding.top - fitPadding.bottom)
    })

    map.easeTo({
      center: fit.center,
      duration,
      padding,
      zoom: Math.min(Math.max(fit.zoom, globeZoom), maxZoom)
    })
  }

  // The camera's padding: room for the drawer while it is open.
  const padding = (map: MapLibreMap) =>
    listing.rows.length > 0 ? drawerPadding(map) : noPadding

  // Shows the camera's view again after the map resizes (between screen
  // sizes, or as the drawer moves from the side to the bottom), with the
  // drawer's current padding while it is open. A map the user moved stays
  // where they left it.
  const recenter = () => {
    const map = mapRef.current?.getMap()
    const view = cameraView.current
    if (!map || view.kind === 'free') return

    if (view.kind === 'point') {
      map.jumpTo({ center: view.center, padding: padding(map) })
      return
    }

    if (view.kind === 'fit') {
      fitPositions(view.positions, { duration: 0, padding })
      return
    }

    showOverview(0)
  }

  // Every point in view, beside the drawer while it is open.
  const showOverview = (duration: number) => {
    const map = mapRef.current?.getMap()
    if (!map || !overview) return

    cameraView.current = { kind: 'overview' }

    if ('bounds' in overview) {
      fitPositions(overview.bounds, { duration, maxZoom: 11, padding })
      return
    }

    const { clientHeight, clientWidth } = map.getContainer()
    map.easeTo({
      center: overview.center,
      duration,
      padding: padding(map),
      zoom: globeFillZoom(Math.min(clientWidth, clientHeight), 0.9)
    })
  }

  const zoomTo = (point: SelectedBulkPoint) => {
    const map = mapRef.current

    cameraView.current = { kind: 'point', center: point.coordinates }
    map?.easeTo({
      center: point.coordinates,
      duration: 600,
      padding: drawerPadding(map.getMap()),
      zoom: Math.max(map.getZoom(), pointZoom)
    })
    onFocusRow(point.rowIndex)
  }

  // Draws the line from a point to its pair, and fits both in view.
  const connectToPair = (point: SelectedBulkPoint) => {
    // The same button on either card of a connected pair disconnects it.
    if (linkedRows.includes(point.rowIndex)) {
      setConnectedRow(null)
      return
    }

    const positions = [
      point.coordinates,
      ...pairOf(point).map(
        (feature) => feature.geometry.coordinates as [number, number]
      )
    ]

    cameraView.current = { kind: 'fit', positions }
    fitPositions(positions)
    setConnectedRow(point.rowIndex)
    onFocusRow(point.rowIndex)
  }
  const connected =
    connectedRow === null ? undefined : pointByRow.get(connectedRow)
  const connectedPair = connected ? pairOf(toSelected(connected)) : []
  const linkedRows = connected
    ? [connectedRow, ...connectedPair.map((pair) => pair.properties.rowIndex)]
    : []
  const pairLines = {
    type: 'FeatureCollection' as const,
    features: connected
      ? connectedPair.map((pair) => ({
          type: 'Feature' as const,
          properties: {},
          geometry: {
            type: 'LineString' as const,
            coordinates: [
              connected.geometry.coordinates,
              pair.geometry.coordinates
            ]
          }
        }))
      : []
  }
  // The drawer's points, and a connected pair, drawn over everything.
  const highlighted = [
    ...listed,
    ...connectedPair.filter((pair) => !listed.includes(pair))
  ]

  // Everything within a few pixels of the click: loose points, and every
  // point of any cluster there, listed together in the drawer.
  const handleClick = async ({ point, target }: MapLayerMouseEvent) => {
    const hits = target.queryRenderedFeatures(
      [
        [point.x - hitSlop, point.y - hitSlop],
        [point.x + hitSlop, point.y + hitSlop]
      ],
      { layers: interactiveLayerIds }
    )

    if (hits.length === 0) {
      close()
      return
    }

    const source = target.getSource<GeoJSONSource>(sourceId)
    const clusterSizes = new globalThis.Map<number, number>()
    const rows = new Set<number>()

    for (const hit of hits) {
      if (hit.layer.id === clusterLayerId) {
        clusterSizes.set(
          Number(hit.properties.cluster_id),
          Number(hit.properties.point_count)
        )
      } else if (isPointProperties(hit.properties)) {
        rows.add(hit.properties.rowIndex)
      }
    }

    let total = rows.size

    for (const [clusterId, size] of clusterSizes) {
      total += size

      for (const leaf of (await source?.getClusterLeaves(
        clusterId,
        listLimit,
        0
      )) ?? []) {
        if (isPointProperties(leaf.properties)) {
          rows.add(leaf.properties.rowIndex)
        }
      }
    }

    // Centred beside the drawer that opens to list them.
    const [first] = hits
    if (first.geometry.type === 'Point') {
      cameraView.current = {
        kind: 'point',
        center: first.geometry.coordinates as [number, number]
      }
      target.easeTo({
        center: first.geometry.coordinates as [number, number],
        duration: 300,
        padding: drawerPadding(target)
      })
    }

    const listedRows = [...rows].sort((a, b) => a - b).slice(0, listLimit)

    // A new spot starts afresh, without a connected pair.
    setListing({ rows: listedRows, total })
    setConnectedRow(null)
    onFocusRow(listedRows.length === 1 ? listedRows[0] : null)
  }

  return (
    <>
      <Map
        ref={mapRef}
        initialViewState={initialViewState}
        mapStyle={
          colorMode === 'dark'
            ? 'https://tiles.openfreemap.org/styles/fiord'
            : geoswapLightMapStyle
        }
        attributionControl={false}
        // Pinned to its container rather than sized as a percentage of it,
        // so it fills a container whose height comes from flex layout.
        style={{ position: 'absolute', inset: 0 }}
        cursor={hovering ? 'pointer' : 'grab'}
        cooperativeGestures={scrollLock}
        onLoad={({ target }) => fillWithGlobe(target)}
        onMoveStart={(event) => {
          // A drag, scroll, or pinch: the user's own view from now on.
          if (event.originalEvent) cameraView.current = { kind: 'free' }
        }}
        onResize={recenter}
        // MapLibre 5's globe: curved when zoomed out, easing into flat
        // Mercator as you zoom in, as on the Convert page.
        projection='globe'
        interactiveLayerIds={interactiveLayerIds}
        onClick={(event) => void handleClick(event)}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <Source
          id={sourceId}
          type='geojson'
          data={points}
          cluster
          clusterMaxZoom={clusterMaxZoom}
          clusterRadius={clusterRadius}
          maxzoom={sourceMaxZoom}
        >
          <Layer
            id={clusterLayerId}
            type='circle'
            filter={['has', 'point_count']}
            paint={{
              'circle-color': color(
                colorMode === 'dark' ? 'gray.300' : 'gray.700'
              ),
              'circle-opacity': 0.9,
              'circle-radius': [
                'step',
                ['get', 'point_count'],
                14,
                100,
                18,
                1000,
                24
              ],
              'circle-stroke-color': stroke,
              'circle-stroke-width': 2
            }}
          />
          <Layer
            id='bulk-cluster-counts'
            type='symbol'
            filter={['has', 'point_count']}
            layout={{
              'text-field': ['get', 'point_count_abbreviated'],
              'text-font': ['Noto Sans Bold'],
              'text-size': 12
            }}
            paint={{
              'text-color': color(colorMode === 'dark' ? 'gray.900' : 'white')
            }}
          />
          <Layer
            id={pointLayerId}
            type='circle'
            filter={['!', ['has', 'point_count']]}
            paint={{
              'circle-color': interpretationColor,
              'circle-radius': 6,
              'circle-stroke-color': stroke,
              'circle-stroke-width': 1.5
            }}
          />
        </Source>
        {/* A connected pair's dashed line, as on the Convert map. */}
        <Source id='bulk-pair-line' type='geojson' data={pairLines}>
          <Layer
            id='bulk-pair-line'
            type='line'
            paint={{
              'line-color': color(
                colorMode === 'dark' ? 'gray.400' : 'gray.500'
              ),
              'line-width': 1.5,
              'line-dasharray': [3, 3]
            }}
          />
        </Source>
        {/* The drawer's points, and a connected pair, drawn unclustered over
            everything, so each stays visible even where it shares a cluster. */}
        <Source
          id='bulk-selection'
          type='geojson'
          data={{ type: 'FeatureCollection', features: highlighted }}
        >
          <Layer
            id='bulk-selected-points'
            type='circle'
            paint={{
              'circle-color': interpretationColor,
              'circle-radius': [
                'case',
                ['==', ['get', 'rowIndex'], focusedRow ?? -1],
                9,
                7
              ],
              'circle-stroke-color': color(
                colorMode === 'dark' ? 'gray.50' : 'gray.900'
              ),
              'circle-stroke-width': 2
            }}
          />
        </Source>
      </Map>
      {/* Top right, and beside the drawer while it is open there from md. */}
      <MapZoomControls
        top={{ base: 3, md: 4 }}
        // The drawer is 20rem wide and inset 1rem from the map's edge.
        right={{
          base: 3,
          md: listed.length > 0 ? 'calc(21rem + {spacing.3})' : 4
        }}
        transition='right 0.2s'
        fit={
          overview
            ? {
                label: 'Zoom to fit all points',
                onFit: () => showOverview(600)
              }
            : undefined
        }
        mapRef={mapRef}
        // The user's own view from now on, like a scroll or pinch.
        onZoom={() => {
          cameraView.current = { kind: 'free' }
        }}
        tooltipPlacement='left'
      />
      <PointsDrawer
        container={container}
        focusedRow={focusedRow}
        hasPair={(point) => pairOf(point).length > 0}
        links={links}
        onClose={close}
        onZoomTo={zoomTo}
        onZoomToArea={() => {
          const positions = listed.map(
            (feature) => feature.geometry.coordinates as [number, number]
          )

          cameraView.current = { kind: 'fit', positions }
          fitPositions(positions)
        }}
        connectedRow={connectedRow}
        onConnectPair={connectToPair}
        pairPoints={connectedPair.map(toSelected)}
        points={listed.map(toSelected)}
        recordName={recordName}
        total={listing.total}
      />
    </>
  )
}

export default BulkMap
