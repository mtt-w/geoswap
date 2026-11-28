import 'maplibre-gl/dist/maplibre-gl.css'

import { useMemo, useState, type ReactNode } from 'react'
import type { ColorMode } from '@/components/ui'
import {
  bulkPointBounds,
  type BulkPointCollection,
  type BulkPointProperties
} from '@/lib/bulk/mapPoints'
import { useChakraContext } from '@chakra-ui/react'
import { geoswapLightMapStyle } from '@geoswap/ui/map-styles'
import type { GeoJSONSource } from 'maplibre-gl'
import Map, {
  Layer,
  Popup,
  Source,
  type MapLayerMouseEvent
} from 'react-map-gl/maplibre'

export interface SelectedBulkPoint extends BulkPointProperties {
  coordinates: [number, number]
}

export interface BulkMapProps {
  colorMode: ColorMode
  points: BulkPointCollection
  renderPopup: (point: SelectedBulkPoint) => ReactNode
}

const sourceId = 'bulk-results'
const clusterLayerId = 'bulk-clusters'
const pointLayerId = 'bulk-points'
const interactiveLayerIds = [clusterLayerId, pointLayerId]
// Extra room at the top keeps the first cluster clear of the legend.
const fitPadding = { top: 72, bottom: 48, left: 48, right: 48 }

const isPointProperties = (
  value: Record<string, unknown> | null
): value is Record<string, unknown> & BulkPointProperties =>
  typeof value?.rowIndex === 'number' &&
  typeof value.interpretation === 'string'

// One clustered GeoJSON source and circle layers: no DOM marker per point, so
// 20,000 results stay cheap. Loaded lazily when the Map tab first opens.
const BulkMap = ({ colorMode, points, renderPopup }: BulkMapProps) => {
  const system = useChakraContext()
  const [selected, setSelected] = useState<SelectedBulkPoint | null>(null)
  const [hovering, setHovering] = useState(false)
  const bounds = useMemo(() => bulkPointBounds(points), [points])
  const color = (token: string) => system.token(`colors.${token}`)
  const stroke = color(colorMode === 'dark' ? 'gray.900' : 'white')

  const handleClick = async ({ features, target }: MapLayerMouseEvent) => {
    const feature = features?.[0]

    if (!feature || feature.geometry.type !== 'Point') {
      setSelected(null)
      return
    }

    const [lng, lat] = feature.geometry.coordinates

    if (feature.layer.id === clusterLayerId) {
      const source = target.getSource<GeoJSONSource>(sourceId)
      const zoom = await source?.getClusterExpansionZoom(
        Number(feature.properties.cluster_id)
      )

      target.easeTo({ center: [lng, lat], zoom })
      return
    }

    if (isPointProperties(feature.properties)) {
      // Centre the point horizontally, just above the bottom edge, so the
      // popup always has room above it, even on a narrow phone map.
      const { clientHeight } = target.getContainer()

      target.easeTo({
        center: [lng, lat],
        duration: 300,
        offset: [0, clientHeight / 2 - 40]
      })
      setSelected({ ...feature.properties, coordinates: [lng, lat] })
    }
  }

  return (
    <Map
      initialViewState={
        bounds
          ? { bounds, fitBoundsOptions: { padding: fitPadding, maxZoom: 11 } }
          : { longitude: 0, latitude: 20, zoom: 1 }
      }
      mapStyle={
        colorMode === 'dark'
          ? 'https://tiles.openfreemap.org/styles/fiord'
          : geoswapLightMapStyle
      }
      attributionControl={false}
      cursor={hovering ? 'pointer' : 'grab'}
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
        clusterMaxZoom={14}
        clusterRadius={44}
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
            'circle-color': [
              'match',
              ['get', 'interpretation'],
              'xy',
              color('blue.500'),
              'yx',
              color('lime.500'),
              color('gray.400')
            ],
            'circle-radius': [
              'case',
              ['==', ['get', 'rowIndex'], selected?.rowIndex ?? -1],
              9,
              6
            ],
            'circle-stroke-color': stroke,
            'circle-stroke-width': 1.5
          }}
        />
      </Source>
      {selected ? (
        <Popup
          anchor='bottom'
          closeOnClick={false}
          latitude={selected.coordinates[1]}
          longitude={selected.coordinates[0]}
          maxWidth='250px'
          offset={12}
          onClose={() => setSelected(null)}
        >
          {renderPopup(selected)}
        </Popup>
      ) : null}
    </Map>
  )
}

export default BulkMap
