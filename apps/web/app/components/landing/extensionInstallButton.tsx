import { Button, Icon, Link, type ButtonProps } from '@chakra-ui/react'
import { FaFirefoxBrowser } from 'react-icons/fa6'
import { LuChrome } from 'react-icons/lu'

import { extensionStores, type ExtensionStore } from './extensionStore'

type ExtensionInstallButtonProps = Omit<ButtonProps, 'asChild' | 'children'> & {
  label?: string
  showIcon?: boolean
  store: ExtensionStore
}

const storeIcons = {
  chrome: LuChrome,
  firefox: FaFirefoxBrowser
} satisfies Record<ExtensionStore, typeof LuChrome>

const ExtensionInstallButton = ({
  label,
  showIcon = true,
  store,
  ...buttonProps
}: ExtensionInstallButtonProps) => {
  const storeDetails = extensionStores[store]
  const StoreIcon = storeIcons[store]

  return (
    <Button {...buttonProps} asChild>
      <Link
        textDecoration={'none'}
        href={storeDetails.url}
        rel='noreferrer'
        target='_blank'
        variant={'plain'}
      >
        {showIcon && (
          <Icon>
            <StoreIcon />
          </Icon>
        )}
        {label ?? `Install for ${storeDetails.browserName}`}
      </Link>
    </Button>
  )
}

export { ExtensionInstallButton, storeIcons }
