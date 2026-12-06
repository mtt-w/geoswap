import { Fragment } from 'react'
import {
  BulletList,
  DocumentBlocks,
  DocumentLayout,
  DocumentSubsection
} from '@/components/document'
import { Link, Span, Text } from '@chakra-ui/react'

import { legalSource } from './operator'
import type { LegalBlock, LegalDocumentContent, LegalRichText } from './types'

// "01", "02", … for the contents list and the section labels.
export const sectionNumber = (index: number) =>
  String(index + 1).padStart(2, '0')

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

const Blocks = ({ blocks }: { blocks: LegalBlock[] }) =>
  blocks.map((block, index) => <Block key={index} block={block} />)

// One legal document: numbered sections in the shared document layout, with
// the credit the adapted policies require.
const LegalDocument = ({ document }: { document: LegalDocumentContent }) => (
  <DocumentLayout
    eyebrow='GeoSwap / Legal'
    facts={[
      ['Effective Date', document.effectiveDate],
      ['Last Updated', document.lastUpdated]
    ].map(([label, date]) => ({
      label,
      value: <time dateTime={date}>{date}</time>
    }))}
    footer={
      <>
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
      </>
    }
    sections={document.sections.map((section, index) => ({
      id: section.id,
      title: section.title,
      marker: sectionNumber(index),
      label: sectionNumber(index),
      content: (
        <>
          {section.blocks.length > 0 && (
            <DocumentBlocks>
              <Blocks blocks={section.blocks} />
            </DocumentBlocks>
          )}
          {section.subsections?.map((subsection) => (
            <DocumentSubsection
              key={subsection.id}
              id={subsection.id}
              title={subsection.title}
            >
              <Blocks blocks={subsection.blocks} />
            </DocumentSubsection>
          ))}
        </>
      )
    }))}
    subtitle={document.subtitle}
    title={document.title}
  />
)

export { LegalDocument }
