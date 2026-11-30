import { FmtTag, surfaceColor } from '@/components/landing/primitives'
import { Tooltip, useMatchMedia } from '@/components/ui'
import { MAX_FILE_BYTES } from '@/lib/bulk/constants'
import {
  Button,
  FileUpload,
  HStack,
  Icon,
  Span,
  type FileUploadFileChangeDetails
} from '@chakra-ui/react'
import { LuFileUp, LuFlaskConical, LuUpload } from 'react-icons/lu'

import { bulkFileAccept } from './bulkFile'
import { loadBulkSeedFile } from './seedFile'

interface FileSelectionProps {
  onRejectedFile: () => void
  onSelectedFile: (file: File | null) => void
}

const fileChangeHandler =
  ({ onRejectedFile, onSelectedFile }: FileSelectionProps) =>
  (details: FileUploadFileChangeDetails) => {
    if (details.rejectedFiles.length > 0) {
      onRejectedFile()
      return
    }

    onSelectedFile(details.acceptedFiles[0] ?? null)
  }

// The empty workbench: a drop zone that fills the content column.
export const UploadDropzone = ({
  invalid,
  ...selection
}: FileSelectionProps & { invalid: boolean }) => (
  <FileUpload.Root
    flex={1}
    accept={bulkFileAccept}
    invalid={invalid}
    maxFileSize={MAX_FILE_BYTES}
    maxFiles={1}
    onFileChange={fileChangeHandler(selection)}
  >
    <FileUpload.HiddenInput aria-label='Coordinate file' />
    <FileUpload.Dropzone
      gap={4}
      flex={1}
      width='full'
      minHeight='22rem'
      paddingY={16}
      background={surfaceColor}
      borderWidth='2px'
      borderColor='border'
      rounded='xl'
    >
      <Icon boxSize={10} color='blue.fg'>
        <LuUpload />
      </Icon>
      <FileUpload.DropzoneContent gap={2}>
        <Span fontSize='lg' fontWeight='semibold'>
          Drop a coordinate file here, or click to browse
        </Span>
        <Span maxWidth='md' color='fg.muted' fontSize='sm'>
          Up to 10MB and 10,000 records. The file stays in your browser, and the
          first 10 records preview as you adjust the settings.
        </Span>
        <HStack justifyContent='center' gap={1.5} marginTop={2}>
          <FmtTag colorPalette='gray'>CSV</FmtTag>
          <FmtTag colorPalette='gray'>TXT</FmtTag>
          <FmtTag colorPalette='gray'>JSON</FmtTag>
          <FmtTag colorPalette='gray'>GeoJSON</FmtTag>
        </HStack>
        {loadBulkSeedFile ? (
          // Dev only. Stops the click here, so the file picker stays shut.
          <Button
            alignSelf='center'
            marginTop={4}
            onClick={(event) => {
              event.stopPropagation()
              void loadBulkSeedFile?.().then(selection.onSelectedFile)
            }}
            size='xs'
            variant='outline'
          >
            <LuFlaskConical />
            Load seed data (dev)
          </Button>
        ) : null}
      </FileUpload.DropzoneContent>
    </FileUpload.Dropzone>
  </FileUpload.Root>
)

// Replaces the loaded file from the workbench header.
// Between lg and xl, where the button shows only its icon.
const compactQuery = '(min-width: 1024px) and (max-width: 1279.98px)'

export const ChangeFileButton = (selection: FileSelectionProps) => {
  const compact = useMatchMedia(compactQuery)

  return (
    <FileUpload.Root
      width='auto'
      accept={bulkFileAccept}
      maxFileSize={MAX_FILE_BYTES}
      maxFiles={1}
      onFileChange={fileChangeHandler(selection)}
    >
      <FileUpload.HiddenInput aria-label='Replace coordinate file' />
      {/* Icon only from lg to xl, where the header shares one row with the
        title section, the file, and the view tabs. */}
      <Tooltip content='Change file' disabled={!compact}>
        <FileUpload.Trigger asChild>
          <Button aria-label='Change file' size='xs' variant='outline'>
            <LuFileUp />
            <Span display={{ base: 'inline', lg: 'none', xl: 'inline' }}>
              Change file
            </Span>
          </Button>
        </FileUpload.Trigger>
      </Tooltip>
    </FileUpload.Root>
  )
}
