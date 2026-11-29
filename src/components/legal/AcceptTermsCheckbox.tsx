import { CheckIcon } from '@/components/icons/app'
import { Box, Flex, Link, Text } from '@chakra-ui/react'
import { Trans, useTranslation } from 'next-i18next'
import type { ChangeEvent } from 'react'

/** design `.chk` (docs/diseno-mobile.html 11 and 23): a native checkbox
 * drawn as a 22 px box, the label with links to both legal pages (new
 * tab) and its error under it. */
export const AcceptTermsCheckbox = ({
  id,
  isChecked,
  onChange,
  error
}: {
  id: string
  isChecked: boolean
  onChange: (_checked: boolean) => void
  error?: string
}) => {
  const { t } = useTranslation('common')
  const link = (href: string) => (
    <Link
      href={href}
      isExternal
      color="brand.text"
      fontWeight={600}
      textDecoration="underline"
      textUnderlineOffset="2px"
    />
  )
  return (
    <Box mb="14px">
      <Flex
        as="label"
        htmlFor={id}
        gap="10px"
        align="flex-start"
        minH="44px"
        py="2px"
        cursor="pointer"
      >
        <Box position="relative" boxSize="22px" flex="none" mt="1px">
          <Box
            as="input"
            type="checkbox"
            id={id}
            checked={isChecked}
            onChange={(event: ChangeEvent<HTMLInputElement>) =>
              onChange(event.target.checked)
            }
            aria-invalid={!!error || undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            appearance="none"
            boxSize="22px"
            m={0}
            fontSize="16px"
            borderRadius="7px"
            borderWidth="2px"
            borderColor={
              isChecked ? 'brand.solid' : error ? 'danger.text' : 'radio.off'
            }
            bg={isChecked ? 'brand.solid' : 'bg.surface'}
            cursor="pointer"
            _focusVisible={{ boxShadow: 'outline', outline: 'none' }}
          />
          {isChecked && (
            <CheckIcon
              boxSize="14px"
              color="white"
              position="absolute"
              top="4px"
              left="4px"
              pointerEvents="none"
              aria-hidden
            />
          )}
        </Box>
        <Text as="span" fontSize="13px" lineHeight="1.45" color="text.primary">
          <Trans
            t={t}
            i18nKey="legal.accept"
            components={{
              terms: link('/terminos'),
              privacy: link('/privacidad')
            }}
          />
        </Text>
      </Flex>
      {error && (
        <Text
          id={`${id}-error`}
          role="alert"
          color="money.expenseText"
          fontSize="13px"
          mt="2px"
          ml="32px"
        >
          {error}
        </Text>
      )}
    </Box>
  )
}
