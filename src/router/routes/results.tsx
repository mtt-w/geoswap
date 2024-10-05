import 'maplibre-gl/dist/maplibre-gl.css'

import { Box, Flex, Text } from '@chakra-ui/react'
import Map, { Marker } from 'react-map-gl/maplibre'
import { useLocation } from 'react-router-dom'

export const Results = () => {
  const { state } = useLocation()
  console.log(state)
  const latLng = state.coordinates[0]
  const lngLat = state.coordinates[1]
  // const transformRequest = (url) => {
  //   if (url.match('maptiler.com')) {
  //     return {
  //       url: url,
  //       headers: {
  //         origin: 'GeoSwapExtension'
  //       }
  //     }
  //   }
  // }

  return (
    <>
      <Text textStyle={'2xl'}>Results page</Text>
      {state.coordinates.length > 0 && (
        <Flex gap={4}>
          {latLng && (
            <Flex flex={1}>
              <Map
                initialViewState={{
                  longitude: latLng.longitude,
                  latitude: latLng.latitude,
                  zoom: 2
                }}
                style={{ width: '100%', height: '235px' }}
                mapStyle={`https://api.maptiler.com/maps/openstreetmap/style.json?key=${process.env.PLASMO_PUBLIC_MAPTILER_KEY}`}
                // mapStyle='https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
                // transformRequest={transformRequest}
              >
                <Marker
                  longitude={latLng.longitude}
                  latitude={latLng.latitude}
                  color='white'
                />
              </Map>
            </Flex>
          )}
          <Flex flex={1}>
            {lngLat ? (
              <Map
                initialViewState={{
                  longitude: lngLat.longitude,
                  latitude: lngLat.latitude,
                  zoom: 2
                }}
                style={{ width: '100%', height: '235px' }}
                // mapStyle={`https://api.maptiler.com/maps/openstreetmap/style.json?key=${process.env.PLASMO_PUBLIC_MAPTILER_KEY}`}
                mapStyle='https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'
                // transformRequest={transformRequest}
              >
                <Marker
                  longitude={lngLat.longitude}
                  latitude={lngLat.latitude}
                  color='white'
                />
              </Map>
            ) : (
              'Only one valid coordinate'
            )}
          </Flex>
        </Flex>
      )}
    </>
  )
}
