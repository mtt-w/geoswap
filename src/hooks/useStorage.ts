import { useEffect, useState } from 'react'
import type { WxtStorageItem } from 'wxt/storage'

interface debugOptions {
  delay?: number
  throwError?: 'onLoad' | 'onSet'
}

export function useStorage<T>(
  item: WxtStorageItem<T, any>,
  debug?: debugOptions
) {
  const [value, setReactValue] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    const loadValue = async () => {
      try {
        setIsLoading(true)
        if (debug?.delay) {
          await new Promise((resolve) => setTimeout(resolve, debug.delay))
        }
        if (debug?.throwError === 'onLoad') {
          throw new Error('Simulated error on load value')
        }
        const storedValue = await item.getValue()
        setReactValue(storedValue)
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)))
      } finally {
        setIsLoading(false)
      }
    }
    loadValue()
  }, [item, debug])

  useEffect(() => {
    const unwatch = item.watch((newValue: T) => {
      setReactValue(newValue)
    })
    return () => unwatch()
  }, [item])

  const setValue = async (newValue: T) => {
    try {
      if (debug?.throwError === 'onSet') {
        throw new Error('Simulated error on set value')
      }

      await item.setValue(newValue)
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
    }
  }

  const removeValue = async () => {
    try {
      await item.removeValue()
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)))
    }
  }

  const key = item.key
  const fallback = item.fallback

  return { value, setValue, fallback, isLoading, removeValue, key, error }
}
