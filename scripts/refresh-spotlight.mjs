import { readFile } from 'node:fs/promises'

const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', dateStyle: 'short' }).format(new Date())
const previous = process.argv[2] ? JSON.parse(await readFile(process.argv[2], 'utf8')) : null

function imageUrl(asset) {
  if (asset?.t !== 'img' || typeof asset.u !== 'string') return null
  const url = URL.parse(asset.u)
  return url?.protocol === 'https:' && url.hostname === 'res.public.onecdn.static.microsoft' &&
    url.pathname.startsWith('/creativeservice/') && !url.pathname.endsWith('_empty.jpg') ? url.href : null
}

async function lockScreenPhotos(country, locale) {
  const url = new URL('https://arc.msn.com/v3/Delivery/Placement')
  // Windows Content Delivery Manager lock-screen placement. See ORelio/Spotlight-Downloader's SpotlightAPI.md.
  url.search = new URLSearchParams({
    pid: '209567', fmt: 'json', ua: 'WindowsShellClient/0', cdm: '1',
    disphorzres: '1920', dispvertres: '1080', lo: '80217', ctry: country, pl: locale, lc: locale,
  }).toString()
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) })
  if (!response.ok) throw new Error(`Microsoft Spotlight ${locale}: HTTP ${response.status}`)
  const { batchrsp } = await response.json()
  const photos = (batchrsp?.items ?? []).flatMap(({ item }) => {
    try {
      const { ad } = JSON.parse(item)
      const landscape = imageUrl(ad?.image_fullscreen_001_landscape)
      return landscape ? [{ landscape, portrait: imageUrl(ad.image_fullscreen_001_portrait) }] : []
    } catch {
      return []
    }
  })
  if (!photos.length) throw new Error(`Microsoft Spotlight ${locale} returned no lock-screen images`)
  return photos
}

if (previous?.day === day && previous.photos.length > 0) {
  console.log(JSON.stringify(previous, null, 2))
} else {
  const feeds = await Promise.allSettled([lockScreenPhotos('cn', 'zh-CN'), lockScreenPhotos('us', 'en-US')])
  const current = feeds.flatMap(result => result.status === 'fulfilled' ? result.value : [])
  if (!current.length) throw new AggregateError(feeds.map(result => result.reason), 'Microsoft lock-screen feed unavailable')

  const recent = previous?.photos ?? []
  const seen = new Set(recent.map(photo => photo.landscape))
  const pool = [...new Map([...recent, ...current].map(photo => [photo.landscape, photo])).values()]
  // Prefer a newly returned photo. If Microsoft repeats the pool, rotate the previous lead to the end.
  const ordered = [...current.filter(photo => !seen.has(photo.landscape)), ...pool.slice(1), pool[0]]
  const photos = [...new Map(ordered.map(photo => [photo.landscape, photo])).values()].slice(0, 12)
  console.log(JSON.stringify({ day, photos }, null, 2))
}
