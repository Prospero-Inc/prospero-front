import { Box, Flex, type ResponsiveValue } from '@chakra-ui/react'

interface BrandProps {
  /** Glyph size in px; the wordmark scales with it. */
  size?: number
  /** Wordmark color (any Chakra color or semantic token). */
  color?: ResponsiveValue<string>
}

/** The Alcanza glyph alone (same geometry as scripts/icon-source.svg). */
export const BrandGlyph = ({ size = 32 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
    <rect width="512" height="512" rx="112" fill="#5352ED" />
    <circle
      cx="256"
      cy="268"
      r="140"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="60"
      strokeLinecap="round"
      strokeDasharray="733.0 146.6"
      transform="rotate(-60 256 268)"
    />
    <circle cx="256" cy="128" r="26" fill="#FFFFFF" />
  </svg>
)

/** Logo lockup: glyph + "alcanza" wordmark (Montserrat 700, -0.03em). */
export const Brand = ({ size = 32, color = 'text.primary' }: BrandProps) => (
  <Flex
    as="span"
    role="img"
    aria-label="Alcanza"
    display="inline-flex"
    align="center"
    gap={`${Math.round(size * 0.27)}px`}
  >
    <BrandGlyph size={size} />
    <Box
      as="span"
      aria-hidden="true"
      fontWeight={700}
      letterSpacing="-0.03em"
      lineHeight={1}
      fontSize={`${Math.round(size * 0.73)}px`}
      color={color}
    >
      alcanza
    </Box>
  </Flex>
)
