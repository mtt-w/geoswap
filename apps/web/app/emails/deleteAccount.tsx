import { EmailLayout, EmailText, greeting } from './_components/emailLayout'

export interface DeleteAccountEmailProps {
  baseUrl: string
  name: string
  url: string
}

export const DeleteAccountEmail = ({
  baseUrl,
  name,
  url
}: DeleteAccountEmailProps) => (
  <EmailLayout
    baseUrl={baseUrl}
    preview='Confirm that you want to delete your GeoSwap account.'
    heading='Delete your account'
    action={{ label: 'Delete my account', url, destructive: true }}
    note='The link expires in 24 hours. Open it while you’re signed in to GeoSwap. If you didn’t ask for this, you can ignore this email.'
  >
    <EmailText>{greeting(name)}</EmailText>
    <EmailText>
      We got a request to delete your GeoSwap account. This can’t be undone.
    </EmailText>
  </EmailLayout>
)

// Sample data for the React Email preview server (npm run email:dev).
DeleteAccountEmail.PreviewProps = {
  baseUrl: 'http://localhost:5174',
  name: 'Ada Lovelace',
  url: 'http://localhost:5174/app/account#delete-token=preview'
} satisfies DeleteAccountEmailProps

export default DeleteAccountEmail
