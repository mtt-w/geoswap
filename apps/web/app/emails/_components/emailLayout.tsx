import type { ReactNode } from 'react'
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text
} from 'react-email'

// Mail clients ignore the Chakra theme, so these hex values copy its tokens:
// gray.100 page, white surface, gray.200 hairlines, gray.950 header band,
// gray.900 / 600 / 500 text, blue.600 / 700 for the raised button, and
// red.600 / 700 for a destructive one.
const colors = {
  page: '#f1f5f9',
  surface: '#ffffff',
  border: '#e2e8f0',
  band: '#020617',
  fg: '#0f172a',
  muted: '#475569',
  subtle: '#64748b',
  solid: '#0284c7',
  solidEdge: '#0369a1',
  danger: '#dc2626',
  dangerEdge: '#b91c1c'
}

// The theme's fonts are the system stacks, so emails use them too.
const sans =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const mono =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace"

const styles = {
  body: {
    margin: 0,
    padding: '32px 16px',
    background: colors.page,
    fontFamily: sans
  },
  container: {
    maxWidth: '480px',
    overflow: 'hidden',
    background: colors.surface,
    border: `1px solid ${colors.border}`,
    borderRadius: '12px'
  },
  band: { padding: '22px 32px', background: colors.band },
  content: { padding: '32px' },
  heading: {
    margin: '0 0 16px',
    color: colors.fg,
    fontSize: '24px',
    fontWeight: 600,
    letterSpacing: '-0.03em',
    lineHeight: '30px'
  },
  text: {
    margin: '0 0 16px',
    color: colors.muted,
    fontSize: '15px',
    lineHeight: '24px'
  },
  button: {
    display: 'inline-block',
    margin: '8px 0 24px',
    padding: '11px 20px',
    background: colors.solid,
    border: `1px solid ${colors.solidEdge}`,
    borderRadius: '6px',
    color: '#ffffff',
    fontSize: '15px',
    fontWeight: 600,
    lineHeight: '20px',
    textDecoration: 'none'
  },
  small: {
    margin: '0 0 6px',
    color: colors.subtle,
    fontSize: '13px',
    lineHeight: '20px'
  },
  url: {
    color: colors.solidEdge,
    fontFamily: mono,
    fontSize: '12px',
    lineHeight: '18px',
    wordBreak: 'break-all' as const
  },
  // Hr sets its own light gray top border, so replace it with the hairline.
  hr: { margin: '24px 0', borderTop: `1px solid ${colors.border}` },
  footer: {
    margin: '20px 0 0',
    color: colors.subtle,
    fontSize: '12px',
    lineHeight: '18px',
    textAlign: 'center' as const
  },
  footerLink: { color: colors.subtle, textDecoration: 'underline' }
}

interface EmailLayoutProps {
  // Origin the logo and footer link resolve against, such as
  // https://geoswap.io. Mail clients need absolute URLs.
  baseUrl: string
  preview: string
  heading: string
  children: ReactNode
  // destructive: a red button, for an action that can't be undone.
  action: { label: string; url: string; destructive?: boolean }
  note: string
}

// One call-to-action email: the logo on a dark band, the heading and copy, a
// raised button with the link spelled out under it, and a closing note under
// a hairline.
export const EmailLayout = ({
  baseUrl,
  preview,
  heading,
  children,
  action,
  note
}: EmailLayoutProps) => (
  <Html lang='en'>
    <Head />
    <Preview>{preview}</Preview>
    <Body style={styles.body}>
      <Container style={styles.container}>
        <Section style={styles.band}>
          <Img
            src={`${baseUrl}/email/logo.png`}
            width='156'
            height='20'
            alt='GeoSwap'
          />
        </Section>
        <Section style={styles.content}>
          <Heading as='h1' style={styles.heading}>
            {heading}
          </Heading>
          {children}
          <Button
            href={action.url}
            style={
              action.destructive
                ? {
                    ...styles.button,
                    background: colors.danger,
                    border: `1px solid ${colors.dangerEdge}`
                  }
                : styles.button
            }
          >
            {action.label}
          </Button>
          {/* Plain text already carries the link beside the button label. */}
          <Text data-skip-in-text style={styles.small}>
            Or paste this link into your browser:
          </Text>
          <Link data-skip-in-text href={action.url} style={styles.url}>
            {action.url}
          </Link>
          <Hr style={styles.hr} />
          <Text style={{ ...styles.small, margin: 0 }}>{note}</Text>
        </Section>
      </Container>
      <Text style={styles.footer}>
        GeoSwap, a smarter coordinate converter ·{' '}
        <Link href={baseUrl} style={styles.footerLink}>
          {new URL(baseUrl).host}
        </Link>
      </Text>
    </Body>
  </Html>
)

export const EmailText = ({ children }: { children: ReactNode }) => (
  <Text style={styles.text}>{children}</Text>
)

// The greeting line, without a name when the account has none.
export const greeting = (name: string) =>
  name.trim() ? `Hi ${name.trim()},` : 'Hi,'
