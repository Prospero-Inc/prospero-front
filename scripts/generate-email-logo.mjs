// Renders public/brand/email-logo.png (glyph + "alcanza" wordmark, 400 px
// wide, transparent) for the backend's emails, which can't show SVG. Uses
// Chromium so the wordmark is the repo's own Montserrat, not a system font.
// Run in the Playwright image (see CLAUDE.md): node scripts/generate-email-logo.mjs
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const WIDTH = 400
const font = readFileSync(`${root}src/themes/fonts/montserrat-latin-variable.woff2`)
const glyph = readFileSync(`${root}scripts/icon-source.svg`, 'utf8')
const fontUrl = `data:font/woff2;base64,${font.toString('base64')}`

const html = `<style>
@font-face { font-family: M; src: url(${fontUrl}); }
html, body { margin: 0; background: transparent; }
#box { display: flex; justify-content: center; width: ${WIDTH}px; padding: 0.1em 0;
  font: 700 64px M; letter-spacing: -0.03em; color: #1B1B2F; line-height: 1; }
#lockup { display: inline-flex; align-items: center; gap: 0.28em; }
#lockup svg { width: 1.38em; height: 1.38em; flex: none; }
</style><div id="box"><span id="lockup">${glyph}<span>alcanza</span></span></div>`

const browser = await chromium.launch()
const page = await browser.newPage()
await page.setContent(html)
await page.evaluate(() => document.fonts.ready)
if (!(await page.evaluate(() => document.fonts.check('700 64px M')))) {
  throw new Error('Montserrat did not load')
}
// Scale the font so the lockup fills the WIDTH px box (centered in it).
await page.evaluate(width => {
  const lockupWidth = document.getElementById('lockup').getBoundingClientRect().width
  document.getElementById('box').style.fontSize = `${(64 * (width - 2)) / lockupWidth}px`
}, WIDTH)
await page
  .locator('#box')
  .screenshot({ path: `${root}public/brand/email-logo.png`, omitBackground: true })
await browser.close()
console.log('wrote public/brand/email-logo.png')
