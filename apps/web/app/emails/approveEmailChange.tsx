import { EmailLayout, EmailText, greeting } from './_components/emailLayout'

export interface ApproveEmailChangeProps {
  baseUrl: string
  name: string
  newEmail: string
  url: string
}

// Sent to the current address first, so a change needs both inboxes.
export const ApproveEmailChange = ({
  baseUrl,
  name,
  newEmail,
  url
}: ApproveEmailChangeProps) => (
  <EmailLayout
    baseUrl={baseUrl}
    preview='Approve the change to your GeoSwap email.'
    heading='Approve your email change'
    action={{ label: 'Approve change', url }}
    note='The link expires in 1 hour. If you didn’t ask for this, you can ignore this email.'
  >
    <EmailText>{greeting(name)}</EmailText>
    <EmailText>
      We got a request to change your GeoSwap email to {newEmail}.
    </EmailText>
  </EmailLayout>
)

// Sample data for the React Email preview server (npm run email:dev).
ApproveEmailChange.PreviewProps = {
  baseUrl: 'http://localhost:5174',
  name: 'Ada Lovelace',
  newEmail: 'ada@analytical.example',
  url: 'http://localhost:5174/api/auth/verify-email?token=preview&callbackURL=%2Fapp%2Faccount'
} satisfies ApproveEmailChangeProps

export default ApproveEmailChange
