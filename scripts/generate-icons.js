// Regenerates every raster icon from scripts/icon-source.svg (the Alcanza
// master logo): PWA icons, apple-touch-icon, favicon.ico and the iOS launch
// screens in public/splash. Run with `node scripts/generate-icons.js`.
const fs = require('fs')
const path = require('path')
const sharp = require('sharp')

const BRAND = '#5352ED'
const publicDir = path.join(__dirname, '..', 'public')
const master = fs.readFileSync(path.join(__dirname, 'icon-source.svg'), 'utf8')
// iOS/Android crop their own mask: same glyph on a full-bleed square.
const fullBleed = master.replace(/ rx="\d+"/, '')
if (fullBleed === master) throw new Error('master SVG has no rx to strip')

const icons = [
  { svg: master, size: 192, name: 'icon-192.png' },
  { svg: master, size: 512, name: 'icon-512.png' },
  { svg: fullBleed, size: 180, name: 'apple-touch-icon.png' },
  { svg: fullBleed, size: 192, name: 'icon-maskable-192.png' },
  { svg: fullBleed, size: 512, name: 'icon-maskable-512.png' }
]

// Same list as IOS_SPLASH in src/pages/_document.tsx (pixels).
const splashes = [
  [1320, 2868],
  [1206, 2622],
  [1290, 2796],
  [1179, 2556],
  [1284, 2778],
  [1170, 2532],
  [1242, 2688],
  [1125, 2436],
  [828, 1792],
  [750, 1334]
]

const render = (svg, size) =>
  sharp(Buffer.from(svg), { density: 72 * Math.max(1, size / 512) })
    .resize(size, size)
    .png()
    .toBuffer()

// ICO container holding PNG images (supported by every current browser).
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(pngs.length, 4)
  let offset = header.length
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i
    header.writeUInt8(size % 256, e)
    header.writeUInt8(size % 256, e + 1)
    header.writeUInt16LE(1, e + 4)
    header.writeUInt16LE(32, e + 6)
    header.writeUInt32LE(data.length, e + 8)
    header.writeUInt32LE(offset, e + 12)
    offset += data.length
  })
  return Buffer.concat([header, ...pngs.map(p => p.data)])
}

async function main() {
  fs.mkdirSync(path.join(publicDir, 'icons'), { recursive: true })
  for (const { svg, size, name } of icons) {
    fs.writeFileSync(
      path.join(publicDir, 'icons', name),
      await render(svg, size)
    )
    console.log(`wrote icons/${name}`)
  }

  const favicon = await Promise.all(
    [16, 32, 48].map(async size => ({ size, data: await render(master, size) }))
  )
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), ico(favicon))
  console.log('wrote favicon.ico')

  for (const [width, height] of splashes) {
    // Glyph on the brand color: the icon's square blends into the background.
    const size = Math.round(width * 0.35)
    await sharp({ create: { width, height, channels: 3, background: BRAND } })
      .composite([{ input: await render(fullBleed, size), gravity: 'center' }])
      .png()
      .toFile(path.join(publicDir, 'splash', `splash-${width}x${height}.png`))
    console.log(`wrote splash/splash-${width}x${height}.png`)
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
