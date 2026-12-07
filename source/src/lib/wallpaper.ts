import { WALLPAPER_COLLECTIONS } from './defaults'
import { shanghaiDay } from './util'
import type { WallpaperId } from './types'

/**
 * 这些图源不带 CORS，WebGL 玻璃把页面拍成快照时读不到它们（整张图会被跳过，玻璃退化成纯色）。
 * 遇到它们时整页改用 CSS 兜底玻璃（见 src/lib/cssGlass.ts）——它直接采样合成后的页面，
 * 不受 CORS 限制，图照常折射。
 */
export const NO_CORS_SOURCES: WallpaperId[] = ['spotlight', 'nasa']

export function needsCssGlass(source: WallpaperId): boolean {
  return NO_CORS_SOURCES.includes(source)
}

/** 等一张图真正可显示（8 秒超时，可中止）。 */
export function loadWallpaperImage(url: string, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.alt = ''
    image.referrerPolicy = 'no-referrer'
    let done = false
    const cleanup = () => {
      window.clearTimeout(timer)
      image.onload = image.onerror = null
      signal.removeEventListener('abort', fail)
    }
    const fail = () => {
      if (done) return
      done = true
      cleanup()
      image.removeAttribute('src')
      reject(new Error('Wallpaper unavailable'))
    }
    const timer = window.setTimeout(fail, 8000)
    signal.addEventListener('abort', fail, { once: true })
    image.onload = () => {
      if (done) return
      done = true
      cleanup()
      if (image.naturalWidth > 0) resolve(image)
      else reject(new Error('Invalid image'))
    }
    image.onerror = fail
    if (signal.aborted) {
      fail()
      return
    }
    image.src = url
  })
}

/** Peapix 的 Spotlight 合集，带浏览器端 CORS。缓存 30 分钟。 */
export type SpotlightFeed = { time: number; photos: string[] } | null

export async function loadSpotlightPhotos(
  feed: SpotlightFeed,
  controller: AbortController,
): Promise<SpotlightFeed> {
  if (feed && Date.now() - feed.time < 1800000) return feed
  const timeout = window.setTimeout(() => controller.abort(), 6500)
  try {
    const response = await fetch('https://peapix.com/spotlight/feed?n=8', {
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error('Spotlight feed unavailable')
    const data: unknown = await response.json()
    if (!Array.isArray(data)) throw new Error('Invalid Spotlight feed')
    const photos = data
      .map((photo: { fullUrl?: string }) => {
        try {
          const url = new URL(String(photo.fullUrl))
          return url.protocol === 'https:' && url.hostname === 'img.peapix.com' ? url.href : null
        } catch {
          return null
        }
      })
      .filter((value): value is string => Boolean(value))
    if (!photos.length) throw new Error('Empty Spotlight feed')
    if (controller.signal.aborted) throw new Error('Aborted')
    return { time: Date.now(), photos }
  } finally {
    window.clearTimeout(timeout)
  }
}

async function loadBingWallpaper(day: string, stamp: number, controller: AbortController) {
  try {
    return await loadWallpaperImage(
      `https://bing.ee123.net/img/?date=${day.replaceAll('-', '')}&size=1920x1080&_=${stamp}`,
      controller.signal,
    )
  } catch (error) {
    if (controller.signal.aborted) throw error
    const timeout = window.setTimeout(() => controller.abort(), 6500)
    try {
      const response = await fetch(
        `https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN&_=${stamp}`,
        { cache: 'no-store', signal: controller.signal },
      )
      if (!response.ok) throw new Error('Metadata unavailable')
      const body = (await response.json()) as { images?: { enddate?: string; url?: string }[] }
      const photo = body.images?.[0]
      if (!photo || photo.enddate !== day.replaceAll('-', '')) throw new Error('Stale wallpaper')
      const url = new URL(String(photo.url), 'https://cn.bing.com')
      if (url.hostname !== 'cn.bing.com' || url.protocol !== 'https:') throw new Error('Invalid wallpaper URL')
      url.searchParams.set('_', String(stamp))
      window.clearTimeout(timeout)
      return await loadWallpaperImage(url.href, controller.signal)
    } finally {
      window.clearTimeout(timeout)
    }
  }
}

/**
 * 换算出这次要显示的图片地址（并等它加载完）。
 * gradient 由 CSS 负责，这里返回空串。
 */
export async function resolveWallpaperUrl(
  id: WallpaperId,
  offset: number,
  day: string,
  controller: AbortController,
  feed: SpotlightFeed,
  onFeed: (next: SpotlightFeed) => void,
): Promise<string> {
  if (id === 'gradient') return ''
  if (id === 'spotlight') {
    const next = await loadSpotlightPhotos(feed, controller)
    onFeed(next)
    const photos = next?.photos ?? []
    if (!photos.length) throw new Error('Empty Spotlight feed')
    const url = photos[offset % photos.length]
    await loadWallpaperImage(url, controller.signal)
    return url
  }
  if (id === 'bing') {
    const image = await loadBingWallpaper(day, Date.now(), controller)
    return image.src
  }
  if (id === 'picsum') {
    const seed = encodeURIComponent(`stephcu-${day}-${offset}`)
    const url = `https://picsum.photos/seed/${seed}/2560/1440`
    await loadWallpaperImage(url, controller.signal)
    return url
  }
  const collection = WALLPAPER_COLLECTIONS[id] ?? []
  if (!collection.length) throw new Error('No collection')
  const dayNumber = Math.floor(Date.parse(`${day}T00:00:00+08:00`) / 86400000)
  const url = collection[(dayNumber + offset) % collection.length]
  await loadWallpaperImage(url, controller.signal)
  return url
}

export { shanghaiDay }
