import { useEffect, useState, type ReactNode } from 'react'
import {
  Box,
  Flex,
  Heading,
  Link,
  List,
  Separator,
  Span,
  Stack,
  Text,
  type TextProps
} from '@chakra-ui/react'

// One section of a long document: its anchor, its title, the short marker
// beside it in the "On this page" list, and the label above its heading.
export type DocumentSection = {
  id: string
  title: string
  marker: string
  label: ReactNode
  content: ReactNode
}

// A term and its value in the header, such as a date.
export type DocumentFact = {
  label: string
  value: ReactNode
}

// A section counts as current once its top passes this far below the
// viewport top: under the sticky nav, with a little room to spare.
const activeSectionOffset = 120

// The section being read, for the "On this page" highlight.
const useActiveSection = (sections: DocumentSection[]) => {
  const [activeId, setActiveId] = useState(sections[0]?.id)

  useEffect(() => {
    const update = () => {
      let current = sections[0]?.id

      for (const section of sections) {
        const element = document.getElementById(section.id)
        if (!element) continue
        if (element.getBoundingClientRect().top > activeSectionOffset) break
        current = section.id
      }

      setActiveId(current)
    }

    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [sections])

  return activeId
}

// Mono uppercase label: the eyebrow, the header's terms and "On this page".
export const DocumentLabel = (props: TextProps) => (
  <Text
    color='fg.subtle'
    fontFamily='mono'
    fontSize='11px'
    fontWeight='medium'
    letterSpacing='0.14em'
    textTransform='uppercase'
    {...props}
  />
)

export const BulletList = ({ items }: { items: ReactNode[] }) => (
  <List.Root gap={3} paddingStart='19px'>
    {items.map((item, index) => (
      <List.Item key={index} _marker={{ color: 'blue.fg' }} paddingStart='7px'>
        {item}
      </List.Item>
    ))}
  </List.Root>
)

// A section's paragraphs and lists, spaced as body text.
export const DocumentBlocks = ({ children }: { children: ReactNode }) => (
  <Stack gap='18px'>{children}</Stack>
)

export const DocumentSubsection = ({
  children,
  id,
  title
}: {
  children: ReactNode
  id?: string
  title: string
}) => (
  <Box marginTop={8} id={id} scrollMarginTop='88px'>
    <Heading
      as='h3'
      marginBottom='10px'
      color='fg'
      fontSize='md'
      fontWeight='semibold'
      letterSpacing='-0.015em'
    >
      {title}
    </Heading>
    <DocumentBlocks>{children}</DocumentBlocks>
  </Box>
)

const Contents = ({
  activeId,
  sections
}: {
  activeId: string | undefined
  sections: DocumentSection[]
}) => (
  <Box
    as='aside'
    position='sticky'
    top='88px'
    flexShrink={0}
    width='210px'
    aria-label='On this page'
    hideBelow='lg'
  >
    <DocumentLabel>On this page</DocumentLabel>
    <List.Root as='ol' marginTop={4} listStyle='none'>
      {sections.map((section) => {
        const isActive = section.id === activeId

        return (
          <List.Item key={section.id}>
            <Link
              alignItems='flex-start'
              gap='9px'
              display='flex'
              color={isActive ? 'fg' : 'fg.subtle'}
              fontSize='12.5px'
              lineHeight='1.35'
              background={isActive ? 'blue.500/10' : undefined}
              _hover={{ color: 'fg', textDecoration: 'none' }}
              aria-current={isActive ? 'location' : undefined}
              href={`#${section.id}`}
              marginX='-10px'
              paddingX='10px'
              paddingY='7px'
              rounded='md'
            >
              <Span
                flexShrink={0}
                minWidth='24px'
                color='blue.fg'
                fontFamily='mono'
                fontSize='10px'
                lineHeight='1.7'
              >
                {section.marker}
              </Span>
              {section.title}
            </Link>
          </List.Item>
        )
      })}
    </List.Root>
  </Box>
)

type DocumentLayoutProps = {
  eyebrow: string
  title: string
  subtitle: string
  facts: DocumentFact[]
  sections: DocumentSection[]
  // A closing note under the last section.
  footer?: ReactNode
}

// A long public document, laid out like t3.codes' legal pages: a large title
// block, a hairline, then a sticky contents list beside the text. The
// contents, anchors and section labels come from the same sections, so they
// can't drift apart.
export const DocumentLayout = ({
  eyebrow,
  facts,
  footer,
  sections,
  subtitle,
  title
}: DocumentLayoutProps) => {
  const activeId = useActiveSection(sections)

  return (
    <Box
      maxWidth='1280px'
      paddingTop={{ base: 12, md: '116px' }}
      paddingBottom='112px'
      marginX='auto'
      paddingX={6}
    >
      <Box as='header' maxWidth='820px'>
        <DocumentLabel>{eyebrow}</DocumentLabel>
        <Heading
          as='h1'
          marginTop='18px'
          color='fg'
          fontSize={{ base: '56px', md: '92px' }}
          fontWeight='medium'
          lineHeight='0.92'
          letterSpacing='-0.02em'
        >
          {title}
        </Heading>
        <Text
          maxWidth='720px'
          marginTop='34px'
          color='fg.muted'
          fontSize={{ base: 'lg', md: '21px' }}
          lineHeight='1.65'
          letterSpacing='-0.01em'
        >
          {subtitle}
        </Text>
        <Flex as='dl' gap={9} marginTop='38px'>
          {facts.map((fact) => (
            <Box key={fact.label}>
              <DocumentLabel as='dt'>{fact.label}</DocumentLabel>
              <Text
                as='dd'
                marginTop={1}
                color='fg'
                fontFamily='mono'
                fontSize='13px'
              >
                {fact.value}
              </Text>
            </Box>
          ))}
        </Flex>
      </Box>

      <Separator marginY={{ base: 12, md: '72px' }} />

      <Flex alignItems='flex-start' gap='116px'>
        <Contents activeId={activeId} sections={sections} />

        <Box
          as='article'
          width='full'
          maxWidth='720px'
          color='fg.muted'
          fontSize='15.5px'
          lineHeight='1.78'
        >
          {sections.map((section, index) => (
            <Box
              key={section.id}
              as='section'
              marginTop={index === 0 ? 0 : { base: 16, md: '82px' }}
              paddingTop={index === 0 ? 0 : { base: 16, md: '82px' }}
              borderColor='border'
              borderTopWidth={index === 0 ? 0 : '1px'}
              id={section.id}
              // Later sections open with padding that clears the sticky nav.
              scrollMarginTop={index === 0 ? '88px' : 0}
            >
              <Text
                color='fg.muted'
                fontFamily='mono'
                fontWeight='medium'
                letterSpacing='0.12em'
              >
                {section.label}
              </Text>
              <Heading
                as='h2'
                marginTop={2}
                marginBottom={7}
                color='fg'
                fontSize={{ base: '28px', md: '35px' }}
                fontWeight='medium'
                lineHeight='1.1'
                letterSpacing='-0.04em'
              >
                {section.title}
              </Heading>
              {section.content}
            </Box>
          ))}

          {footer && (
            <Text
              marginTop={{ base: 16, md: '82px' }}
              paddingTop={8}
              color='fg.subtle'
              fontSize='sm'
              borderColor='border'
              borderTopWidth='1px'
            >
              {footer}
            </Text>
          )}
        </Box>
      </Flex>
    </Box>
  )
}
