import { Fragment, useEffect, useState, type ReactNode } from 'react'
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

import { legalSource } from './operator'
import type {
  LegalBlock,
  LegalDocumentContent,
  LegalRichText,
  LegalSection,
  LegalSubsection
} from './types'

// "01", "02", … for the contents list and the section labels.
export const sectionNumber = (index: number) =>
  String(index + 1).padStart(2, '0')

// A section counts as current once its top passes this far below the
// viewport top: under the sticky nav, with a little room to spare.
const activeSectionOffset = 120

// The section being read, for the "On this page" highlight.
const useActiveSection = (sections: LegalSection[]) => {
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

// Mono uppercase label: the eyebrow, the date labels and "On this page".
const LegalLabel = (props: TextProps) => (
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

const RichText = ({ text }: { text: LegalRichText }) =>
  (Array.isArray(text) ? text : [text]).map((part, index) => {
    if (typeof part === 'string') return <Fragment key={index}>{part}</Fragment>

    if ('strong' in part) {
      return (
        <Span key={index} color='fg' fontWeight='semibold'>
          {part.strong}
        </Span>
      )
    }

    return (
      <Link
        key={index}
        color='fg'
        textDecoration='underline'
        href={part.href}
        textUnderlineOffset='3px'
      >
        {part.text}
      </Link>
    )
  })

const BulletList = ({ items }: { items: ReactNode[] }) => (
  <List.Root gap={3} paddingStart='19px'>
    {items.map((item, index) => (
      <List.Item key={index} _marker={{ color: 'blue.fg' }} paddingStart='7px'>
        {item}
      </List.Item>
    ))}
  </List.Root>
)

const Block = ({ block }: { block: LegalBlock }) => {
  if (block.type === 'paragraph') {
    return (
      <Text>
        <RichText text={block.text} />
      </Text>
    )
  }

  if (block.type === 'list') {
    return (
      <BulletList
        items={block.items.map((item, index) => (
          <RichText key={index} text={item} />
        ))}
      />
    )
  }

  return (
    <BulletList
      items={block.services.map((service) => (
        <Fragment key={service.name}>
          <Span color='fg' fontWeight='semibold'>
            {service.name}
          </Span>{' '}
          <Span fontStyle='italic'>({service.entity})</Span>.
          <br />
          {service.purpose}
          <br />
          You can view {service.name}’s privacy policy here:{' '}
          <Link
            color='fg'
            textDecoration='underline'
            href={service.privacyUrl}
            rel='noreferrer'
            target='_blank'
            textUnderlineOffset='3px'
          >
            {service.privacyUrl}
          </Link>
          .
        </Fragment>
      ))}
    />
  )
}

const Blocks = ({ blocks }: { blocks: LegalBlock[] }) => (
  <Stack gap='18px'>
    {blocks.map((block, index) => (
      <Block key={index} block={block} />
    ))}
  </Stack>
)

const Subsection = ({ subsection }: { subsection: LegalSubsection }) => (
  <Box marginTop={8} id={subsection.id} scrollMarginTop='88px'>
    <Heading
      as='h3'
      marginBottom='10px'
      color='fg'
      fontSize='md'
      fontWeight='semibold'
      letterSpacing='-0.015em'
    >
      {subsection.title}
    </Heading>
    <Blocks blocks={subsection.blocks} />
  </Box>
)

const Contents = ({
  activeId,
  sections
}: {
  activeId: string | undefined
  sections: LegalSection[]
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
    <LegalLabel>On this page</LegalLabel>
    <List.Root as='ol' marginTop={4} listStyle='none'>
      {sections.map((section, index) => {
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
                width='24px'
                color='blue.fg'
                fontFamily='mono'
                fontSize='10px'
                lineHeight='1.7'
              >
                {sectionNumber(index)}
              </Span>
              {section.title}
            </Link>
          </List.Item>
        )
      })}
    </List.Root>
  </Box>
)

// One legal document, laid out like t3.codes' legal pages: a large title
// block, a hairline, then a sticky numbered contents list beside the text.
const LegalDocument = ({ document }: { document: LegalDocumentContent }) => {
  const activeId = useActiveSection(document.sections)

  return (
    <Box
      maxWidth='1280px'
      paddingTop={{ base: 12, md: '116px' }}
      paddingBottom='112px'
      marginX='auto'
      paddingX={6}
    >
      <Box as='header' maxWidth='820px'>
        <LegalLabel>GeoSwap / Legal</LegalLabel>
        <Heading
          as='h1'
          marginTop='18px'
          color='fg'
          fontSize={{ base: '56px', md: '92px' }}
          fontWeight='medium'
          lineHeight='0.92'
          letterSpacing='-0.02em'
        >
          {document.title}
        </Heading>
        <Text
          maxWidth='720px'
          marginTop='34px'
          color='fg.muted'
          fontSize={{ base: 'lg', md: '21px' }}
          lineHeight='1.65'
          letterSpacing='-0.01em'
        >
          {document.subtitle}
        </Text>
        <Flex as='dl' gap={9} marginTop='38px'>
          {[
            ['Effective Date', document.effectiveDate],
            ['Last Updated', document.lastUpdated]
          ].map(([label, date]) => (
            <Box key={label}>
              <LegalLabel as='dt'>{label}</LegalLabel>
              <Text
                as='dd'
                marginTop={1}
                color='fg'
                fontFamily='mono'
                fontSize='13px'
              >
                <time dateTime={date}>{date}</time>
              </Text>
            </Box>
          ))}
        </Flex>
      </Box>

      <Separator marginY={{ base: 12, md: '72px' }} />

      <Flex alignItems='flex-start' gap='116px'>
        <Contents activeId={activeId} sections={document.sections} />

        <Box
          as='article'
          width='full'
          maxWidth='720px'
          color='fg.muted'
          fontSize='15.5px'
          lineHeight='1.78'
        >
          {document.sections.map((section, index) => (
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
                {sectionNumber(index)}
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
              {section.blocks.length > 0 && <Blocks blocks={section.blocks} />}
              {section.subsections?.map((subsection) => (
                <Subsection key={subsection.id} subsection={subsection} />
              ))}
            </Box>
          ))}

          <Text
            marginTop={{ base: 16, md: '82px' }}
            paddingTop={8}
            color='fg.subtle'
            fontSize='sm'
            borderColor='border'
            borderTopWidth='1px'
          >
            Adapted from the{' '}
            <Link
              color='fg.muted'
              textDecoration='underline'
              href={legalSource.url}
              rel='noreferrer'
              target='_blank'
              textUnderlineOffset='3px'
            >
              {legalSource.name}
            </Link>{' '}
            /{' '}
            <Link
              color='fg.muted'
              textDecoration='underline'
              href={legalSource.licenseUrl}
              rel='noreferrer'
              target='_blank'
              textUnderlineOffset='3px'
            >
              {legalSource.license}
            </Link>
            . We changed the text to describe GeoSwap.
          </Text>
        </Box>
      </Flex>
    </Box>
  )
}

export { LegalDocument }
