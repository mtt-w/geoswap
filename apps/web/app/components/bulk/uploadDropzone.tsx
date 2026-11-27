import { FmtTag, surfaceColor } from '@/components/landing/primitives'
import { MAX_FILE_BYTES } from '@/lib/bulk/constants'
import {
  Button,
  FileUpload,
  HStack,
  Icon,
  Span,
  type FileUploadFileChangeDetails
} from '@chakra-ui/react'
import { LuFileUp, LuUpload } from 'react-icons/lu'

import { bulkFileAccept } from './bulkFile'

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

// The empty workbench: a generous drop zone at the top of the center column.
export const UploadDropzone = ({
  invalid,
  ...selection
}: FileSelectionProps & { invalid: boolean }) => (
  <FileUpload.Root
    accept={bulkFileAccept}
    invalid={invalid}
    maxFileSize={MAX_FILE_BYTES}
    maxFiles={1}
    onFileChange={fileChangeHandler(selection)}
  >
    <FileUpload.HiddenInput aria-label='Coordinate file' />
    <FileUpload.Dropzone
      gap={4}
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
      </FileUpload.DropzoneContent>
    </FileUpload.Dropzone>
  </FileUpload.Root>
)

// Replaces the loaded file from the workbench header.
export const ChangeFileButton = (selection: FileSelectionProps) => (
  <FileUpload.Root
    width='auto'
    accept={bulkFileAccept}
    maxFileSize={MAX_FILE_BYTES}
    maxFiles={1}
    onFileChange={fileChangeHandler(selection)}
  >
    <FileUpload.HiddenInput aria-label='Replace coordinate file' />
    <FileUpload.Trigger asChild>
      <Button size='xs' variant='outline'>
        <LuFileUp />
        Change file
      </Button>
    </FileUpload.Trigger>
  </FileUpload.Root>
)
