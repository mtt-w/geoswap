import { useState } from 'react'
import { toaster } from '@/components/ui'
import { accountActionErrorMessage } from '@/lib/accountErrors'
import { Button } from '@chakra-ui/react'
import { LuDownload } from 'react-icons/lu'

// Fetched rather than linked, so a failure, such as the rate limit, shows as
// a message instead of a downloaded error page.
export const DownloadDataButton = () => {
  const [isPending, setIsPending] = useState(false)

  const download = async () => {
    setIsPending(true)

    try {
      const response = await fetch('/api/auth/export-data')

      if (!response.ok) {
        throw response
      }

      const fileName =
        response.headers
          .get('Content-Disposition')
          ?.match(/filename="([^"]+)"/)?.[1] ?? 'geoswap-data.json'
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      toaster.create({
        type: 'error',
        title: 'Could not download your data',
        description: accountActionErrorMessage(
          error instanceof Response ? { status: error.status } : null
        )
      })
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Button loading={isPending} onClick={download} size='xs' variant='outline'>
      <LuDownload />
      Download
    </Button>
  )
}
