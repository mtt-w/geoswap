// Legal documents are typed data, rendered by LegalDocument. The "On this
// page" list, section numbers and anchors all come from the same sections, so
// they can't drift apart as the policies change.

// A run of text inside a paragraph or list item: plain, bold, or a link.
export type LegalInline =
  | string
  | { strong: string }
  | { text: string; href: string }

export type LegalRichText = LegalInline | LegalInline[]

export type LegalServiceProvider = {
  name: string
  entity: string
  purpose: string
  privacyUrl: string
}

export type LegalBlock =
  | { type: 'paragraph'; text: LegalRichText }
  | { type: 'list'; items: LegalRichText[] }
  | { type: 'services'; services: LegalServiceProvider[] }

export type LegalSubsection = {
  id: string
  title: string
  blocks: LegalBlock[]
}

export type LegalSection = {
  id: string
  title: string
  blocks: LegalBlock[]
  subsections?: LegalSubsection[]
}

export type LegalDocumentContent = {
  title: string
  // The browser tab title.
  metaTitle: string
  description: string
  subtitle: string
  // ISO dates (YYYY-MM-DD). Bump lastUpdated with every change to the text.
  effectiveDate: string
  lastUpdated: string
  sections: LegalSection[]
}
