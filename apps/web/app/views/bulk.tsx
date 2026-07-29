import { useState } from 'react'
import { PageWrapper } from '@/components/layout'
import { allFormatAbbrs } from '@/lib/bulk/convertRows'
import { requireTier } from '@/lib/entitlements.server'
import { isAuthEnabled } from '@/lib/featureFlags.server'
import { Box, Button, Heading, Input, Stack, Text } from '@chakra-ui/react'
import Papa from 'papaparse'
import type { MetaFunction } from 'react-router'

import type { Route } from './+types/bulk'

export const meta: MetaFunction = () => [{ title: 'Bulk conversion — GeoSwap' }]

export async function loader({ request, context }: Route.LoaderArgs) {
  if (!(await isAuthEnabled(context.cloudflare.env, request))) {
    throw new Response('Not found', { status: 404 })
  }

  // Throws 401/403 as a Response; React Router renders the error boundary.
  await requireTier(request, context.cloudflare.env, 'pro')

  return { formats: allFormatAbbrs }
}

type OrderMode = 'yx' | 'xy' | 'both'

export default function Bulk({ loaderData }: Route.ComponentProps) {
  const [file, setFile] = useState<File | null>(null)
  const [headers, setHeaders] = useState<string[]>([])
  const [coordinateColumn, setCoordinateColumn] = useState('')
  const [order, setOrder] = useState<OrderMode>('yx')
  const [formats, setFormats] = useState<string[]>(loaderData.formats)
  const [outputs, setOutputs] = useState<string[]>(['csv'])
  const [error, setError] = useState('')
  const [isConverting, setIsConverting] = useState(false)

  const isGeoJson = Boolean(file?.name.match(/\.(geo)?json$/i))

  // Header sniffing is client-side, so column picking costs no Worker time.
  // Uses the SAME papaparse options as the server's parseInput.ts so the two
  // can't disagree on delimiter, quoting, or BOM handling.
  const onFileChange = async (selected: File | null) => {
    setFile(selected)
    setError('')
    setHeaders([])
    setCoordinateColumn('')

    if (!selected || selected.name.match(/\.(geo)?json$/i)) return

    const text = await selected.slice(0, 64_000).text()
    const parsed = Papa.parse<Record<string, string>>(text, {
      header: true,
      skipEmptyLines: true,
      // Empty string keeps papaparse's delimiter auto-detection on.
      delimiter: '',
      transformHeader: (header) => header.trim(),
      preview: 1
    })
    const sniffed = parsed.meta.fields ?? []

    setHeaders(sniffed)
    setCoordinateColumn(
      sniffed.find((header) =>
        /coord|location|position|latlon|lat/i.test(header)
      ) ??
        sniffed[0] ??
        ''
    )
  }

  const convert = async () => {
    if (!file) return

    setIsConverting(true)
    setError('')

    const completed: string[] = []

    try {
      for (const output of outputs) {
        const form = new FormData()
        form.set('file', file)
        form.set(
          'options',
          JSON.stringify({
            fileType: isGeoJson ? 'geojson' : 'csv',
            coordinateColumn: isGeoJson ? undefined : coordinateColumn,
            order,
            formats
          })
        )

        const response = await fetch(`/api/convert/bulk?output=${output}`, {
          method: 'POST',
          body: form
        })

        if (!response.ok) {
          const body = (await response.json()) as {
            error?: { message?: string }
          }
          const message = body.error?.message ?? 'Conversion failed.'

          throw new Error(
            completed.length > 0
              ? `${completed.join(' and ')} downloaded, but ${output} failed: ${message}`
              : message
          )
        }

        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')

        link.href = url
        link.download = `${file.name.replace(/\.[^.]+$/, '')}-converted.${
          output === 'geojson' ? 'geojson' : 'csv'
        }`
        link.click()
        // ponytail: revoke next tick, not synchronously — revoking the blob
        // URL before the browser starts the download can cancel it on some
        // (non-Chromium) browsers.
        setTimeout(() => URL.revokeObjectURL(url), 0)
        completed.push(output)
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Conversion failed.')
    } finally {
      setIsConverting(false)
    }
  }

  const toggle = (
    value: string,
    list: string[],
    setList: (next: string[]) => void
  ) =>
    setList(
      list.includes(value)
        ? list.filter((item) => item !== value)
        : [...list, value]
    )

  return (
    <PageWrapper alignItems='stretch' justifyContent='flex-start'>
      <Box width='100%' maxWidth='720px' marginX='auto'>
        <Stack gap={6}>
          <Box>
            <Heading textStyle='2xl'>Bulk conversion</Heading>
            <Text color='fg.muted'>
              Upload a CSV or GeoJSON file of up to 10,000 coordinates.
            </Text>
          </Box>

          <Input
            accept='.csv,.txt,.json,.geojson'
            onChange={(event) =>
              onFileChange(event.currentTarget.files?.[0] ?? null)
            }
            paddingY={1}
            type='file'
          />

          {file && !isGeoJson && headers.length > 0 && (
            <Box>
              <Text fontWeight='medium'>Coordinate column</Text>
              {/* ponytail: native select; swap for Chakra's Select (see
                  components/converter/converterPanel.tsx) in a styling pass. */}
              <select
                value={coordinateColumn}
                onChange={(event) => setCoordinateColumn(event.target.value)}
              >
                {headers.map((header) => (
                  <option key={header} value={header}>
                    {header}
                  </option>
                ))}
              </select>
            </Box>
          )}

          <Box>
            <Text fontWeight='medium'>Coordinate order</Text>
            {(['yx', 'xy', 'both'] as OrderMode[]).map((mode) => (
              <label key={mode} style={{ marginRight: '1rem' }}>
                <input
                  type='radio'
                  name='order'
                  checked={order === mode}
                  onChange={() => setOrder(mode)}
                />{' '}
                {mode === 'yx' ? 'Y, X' : mode === 'xy' ? 'X, Y' : 'Both'}
              </label>
            ))}
          </Box>

          <Box>
            <Text fontWeight='medium'>Output formats</Text>
            {loaderData.formats.map((format) => (
              <label key={format} style={{ marginRight: '1rem' }}>
                <input
                  type='checkbox'
                  checked={formats.includes(format)}
                  onChange={() => toggle(format, formats, setFormats)}
                />{' '}
                {format}
              </label>
            ))}
          </Box>

          <Box>
            <Text fontWeight='medium'>File format</Text>
            {['csv', 'geojson'].map((output) => (
              <label key={output} style={{ marginRight: '1rem' }}>
                <input
                  type='checkbox'
                  checked={outputs.includes(output)}
                  onChange={() => toggle(output, outputs, setOutputs)}
                />{' '}
                {output.toUpperCase()}
              </label>
            ))}
          </Box>

          {error && <Text color='fg.error'>{error}</Text>}

          <Button
            disabled={!file || formats.length === 0 || outputs.length === 0}
            loading={isConverting}
            onClick={convert}
          >
            Convert
          </Button>
        </Stack>
      </Box>
    </PageWrapper>
  )
}
