import { afterEach, describe, expect, it, vi } from 'vitest'

import { useBulkConversionForm } from './useBulkConversionForm'

const { cleanups } = vi.hoisted(() => ({ cleanups: [] as Array<() => void> }))

// Exercise the hook's handlers with the real TanStack form state machine,
// without a DOM renderer. React state only controls inspection/loading UI.
vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>()

  return {
    ...react,
    useRef: <T>(current: T) => ({ current }),
    useState: <T>(initial: T) => [initial, vi.fn()]
  }
})

vi.mock('@tanstack/react-form', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-form')>()

  return {
    ...actual,
    useForm: (options: Parameters<typeof actual.useForm>[0]) => {
      const form = new actual.FormApi(options)
      cleanups.push(form.mount())
      return form
    }
  }
})

vi.mock('@/components/ui', () => ({ toaster: { create: vi.fn() } }))

const formatOptions = [{ label: 'Decimal degrees', value: 'DD' }]

afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup())
})

describe('bulk file selection validation', () => {
  it.each([
    ['combined.csv', 'name,coordinates\nGiza,29.9792 31.1342\n', 'single'],
    ['separate.csv', 'latitude,longitude\n29.9792,31.1342\n', 'separate'],
    [
      'coordinates.geojson',
      '{"type":"FeatureCollection","features":[]}',
      'single'
    ]
  ])(
    'enables submission after inspecting %s without changing options',
    async (filename, contents, mappingType) => {
      const { form, handleSelectedFile } = useBulkConversionForm(
        formatOptions,
        vi.fn()
      )

      expect(form.state.canSubmit).toBe(false)
      await handleSelectedFile(new File([contents], filename))

      expect(form.state.values.csvMappingType).toBe(mappingType)
      expect(form.state.values.errorRows).toBe('all')
      expect(form.state.canSubmit).toBe(true)
      expect(form.state.errors).toEqual([])
    }
  )

  it('disables submission again when the file is removed or rejected', async () => {
    const { form, handleSelectedFile } = useBulkConversionForm(
      formatOptions,
      vi.fn()
    )

    await handleSelectedFile(
      new File(['coordinates\n29.9792 31.1342\n'], 'coordinates.csv')
    )
    expect(form.state.canSubmit).toBe(true)

    await handleSelectedFile(null)
    expect(form.state.canSubmit).toBe(false)

    await handleSelectedFile(new File(['unsupported'], 'coordinates.pdf'))
    expect(form.state.values.file).toBeNull()
    expect(form.state.canSubmit).toBe(false)
  })
})
