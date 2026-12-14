/**
 * Rasterises the Art Deco emblem for the PWA manifest, the Android launcher
 * and the splash screen. Run `npm run icons` after changing public/icon.svg.
 */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const svg = await readFile(join(root, 'public', 'icon.svg'))

const exists = async (path) => {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

const iconsDir = join(root, 'public', 'icons')
await mkdir(iconsDir, { recursive: true })

const sizes = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
  ['apple-touch-icon.png', 180],
]

for (const [name, size] of sizes) {
  await sharp(svg).resize(size, size).png({ compressionLevel: 9 }).toFile(join(iconsDir, name))
}

const androidRes = join(root, 'android', 'app', 'src', 'main', 'res')
if (await exists(androidRes)) {
  const densities = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ]

  for (const [folder, size] of densities) {
    await mkdir(join(androidRes, folder), { recursive: true })
    const png = await sharp(svg).resize(size, size).png().toBuffer()
    await writeFile(join(androidRes, folder, 'ic_launcher.png'), png)
    await writeFile(join(androidRes, folder, 'ic_launcher_round.png'), png)
    await writeFile(join(androidRes, folder, 'ic_launcher_foreground.png'), png)
  }

  // Adaptive icon: solid emerald plate + the gold M in the safe zone.
  const foreground = `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <group android:translateX="30" android:translateY="26">
        <path
            android:pathData="M9.5,45 L9.5,13.5 L24,32.5 L38.5,13.5 L38.5,45"
            android:strokeColor="#D8B46A"
            android:strokeWidth="8.5"
            android:strokeLineCap="butt"
            android:strokeLineJoin="miter"
            android:fillColor="@android:color/transparent" />
        <path
            android:pathData="M9.5,17 L9.5,42 M38.5,17 L38.5,42"
            android:strokeColor="#F4EFE6"
            android:strokeWidth="1.1"
            android:strokeAlpha="0.4"
            android:fillColor="@android:color/transparent" />
        <path
            android:pathData="M4,48.5 L15,48.5 M33,48.5 L44,48.5"
            android:strokeColor="#D8B46A"
            android:strokeWidth="3"
            android:fillColor="@android:color/transparent" />
    </group>
</vector>
`
  await mkdir(join(androidRes, 'drawable'), { recursive: true })
  await mkdir(join(androidRes, 'values'), { recursive: true })
  await writeFile(join(androidRes, 'drawable', 'ic_launcher_foreground.xml'), foreground)
  await writeFile(
    join(androidRes, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B1917</color>
</resources>
`,
  )

  const adaptiveFolder = join(androidRes, 'mipmap-anydpi-v26')
  await mkdir(adaptiveFolder, { recursive: true })
  const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
    <monochrome android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`
  await writeFile(join(adaptiveFolder, 'ic_launcher.xml'), adaptive)
  await writeFile(join(adaptiveFolder, 'ic_launcher_round.xml'), adaptive)
}

console.log('MONOLITH icons generated.')
