import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  chakra,
  Flex,
  Icon,
  Input,
  InputGroup,
  Kbd,
  type HTMLChakraProps
} from '@chakra-ui/react'
import { LuSearch } from 'react-icons/lu'
import { href, useLocation, useNavigate, useSearchParams } from 'react-router'

import { panelColor } from './appColors'

export const convertPath = href('/convert')
export const convertQueryParam = 'q'

/** The Convert page URL that converts `input`. */
export const convertHref = (input: string) =>
  `${convertPath}?${new URLSearchParams({ [convertQueryParam]: input.trim() })}`

/**
 * Whether submitting `value` converts anything: not when it is empty, or when
 * it is the input already converted (surrounding whitespace aside).
 */
export const shouldConvert = (value: string, converted: string) => {
  const next = value.trim()
  return next !== '' && next !== converted.trim()
}

// Apple keyboards say ⌘ for the shortcut. Read after hydration only; the
// server and first paint say Ctrl.
const subscribeNever = () => () => {}
const useIsApple = () =>
  useSyncExternalStore(
    subscribeNever,
    () => /Mac|iPhone|iPad/.test(navigator.platform),
    () => false
  )

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

// The always-present coordinate entry in the app's top bar. Enter opens the
// Convert page for that input; on the Convert page it mirrors the converted
// input, so it is the page's own input bar. Ctrl/⌘ K or / focuses it; the
// key hints only show from md, where there is room and likely a keyboard.
export const QuickConvert = (props: HTMLChakraProps<'form'>) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams] = useSearchParams()
  const converted =
    pathname === convertPath ? (searchParams.get(convertQueryParam) ?? '') : ''
  const [value, setValue] = useState(converted)
  const [followed, setFollowed] = useState(converted)
  const inputRef = useRef<HTMLInputElement>(null)
  const isApple = useIsApple()

  // Follow the URL when it changes underneath (examples, back and forward).
  if (followed !== converted) {
    setFollowed(converted)
    setValue(converted)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut =
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') ||
        (event.key === '/' && !isTyping(event.target))
      if (!shortcut) return
      event.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <chakra.form
      role='search'
      aria-label='Convert a coordinate'
      onSubmit={(event) => {
        event.preventDefault()
        if (shouldConvert(value, converted)) void navigate(convertHref(value))
      }}
      {...props}
    >
      <InputGroup
        width='full'
        endElement={
          value.trim() ? (
            // The Enter hint doubles as the submit button.
            <Kbd
              color='fg.subtle'
              _hover={{ color: 'fg' }}
              cursor='pointer'
              asChild
              focusVisibleRing='outside'
              hideBelow='md'
              size='sm'
              variant='outline'
            >
              <chakra.button aria-label='Convert' type='submit'>
                ↵
              </chakra.button>
            </Kbd>
          ) : (
            <Flex gap={1} hideBelow='md'>
              <Kbd color='fg.subtle' size='sm' variant='outline'>
                {isApple ? '⌘' : 'Ctrl'}
              </Kbd>
              <Kbd color='fg.subtle' size='sm' variant='outline'>
                K
              </Kbd>
            </Flex>
          )
        }
        startElement={
          <Icon boxSize={4} color='fg.subtle'>
            <LuSearch />
          </Icon>
        }
      >
        <Input
          ref={inputRef}
          fontFamily='mono'
          fontSize='13px'
          background={panelColor}
          borderColor='border'
          _placeholder={{ fontFamily: 'body', color: 'fg.subtle' }}
          aria-label='Coordinate to convert'
          autoComplete='off'
          enterKeyHint='go'
          name={convertQueryParam}
          onChange={(event) => setValue(event.target.value)}
          placeholder='Enter a coordinate…'
          rounded='md'
          size='sm'
          spellCheck={false}
          value={value}
        />
      </InputGroup>
    </chakra.form>
  )
}
