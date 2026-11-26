import { MAX_FILE_BYTES } from '@/lib/bulk/constants'
import { Box, FileUpload, Icon, Span, Text } from '@chakra-ui/react'
import { LuUpload } from 'react-icons/lu'

import { bulkFileAccept } from './bulkFile'
import { SectionCard } from './sectionCard'

interface UploadStepProps {
  error: string
  file: File | null
  isInspecting: boolean
  onRejectedFile: () => void
  onSelectedFile: (file: File | null) => void
}

export const UploadStep = ({
  error,
  file,
  isInspecting,
  onRejectedFile,
  onSelectedFile
}: UploadStepProps) => {
  return (
    <SectionCard
      description='Choose one CSV or GeoJSON file. It stays in your browser until you convert.'
      step={1}
      title='Upload coordinates'
    >
      <FileUpload.Root
        accept={bulkFileAccept}
        acceptedFiles={file ? [file] : []}
        invalid={Boolean(error) && !file}
        maxFileSize={MAX_FILE_BYTES}
        maxFiles={1}
        onFileChange={(details) => {
          if (details.rejectedFiles.length > 0) {
            onRejectedFile()
            return
          }

          onSelectedFile(details.acceptedFiles[0] ?? null)
        }}
      >
        <FileUpload.HiddenInput />
        <FileUpload.Label fontWeight='medium'>Coordinate file</FileUpload.Label>
        <FileUpload.Dropzone
          background='bg.subtle'
          borderColor='border'
          marginTop={2}
          minHeight='160px'
          width='full'
        >
          <Icon color='blue.fg' fontSize='2xl'>
            <LuUpload />
          </Icon>
          <FileUpload.DropzoneContent>
            <Span fontWeight='semibold'>
              Drop a file here or click to browse
            </Span>
            <Span color='fg.muted' fontSize='sm'>
              CSV, TXT, JSON, or GeoJSON · 10MB maximum
            </Span>
          </FileUpload.DropzoneContent>
        </FileUpload.Dropzone>
        <Box marginTop={3}>
          <FileUpload.List clearable showSize />
        </Box>
      </FileUpload.Root>

      {isInspecting ? (
        <Text marginTop={3} color='fg.muted' fontSize='sm'>
          Reading file headers…
        </Text>
      ) : null}
    </SectionCard>
  )
}
