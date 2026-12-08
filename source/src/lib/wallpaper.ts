import { WALLPAPER_COLLECTIONS } from './defaults'
import { shanghaiDay } from './util'
import type { WallpaperId } from './types'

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

const SPOTLIGHT_FEED = 'https://raw.githubusercontent.com/StephenJiang30/stephcu-com/refs/heads/spotlight-data/spotlight.json'
type SpotlightPhoto = { landscape: string; portrait: string | null }
export type SpotlightFeed = { day: string; time: number; photos: SpotlightPhoto[] } | null

function spotlightImage(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname === 'res.public.onecdn.static.microsoft' &&
      url.pathname.startsWith('/creativeservice/') ? url.href : null
  } catch {
    return null
  }
}

export async function loadSpotlightPhotos(
  feed: SpotlightFeed,
  day: string,
  controller: AbortController,
): Promise<NonNullable<SpotlightFeed>> {
  if (feed && (feed.day === day || Date.now() - feed.time < 120000)) return feed
  // Time out the metadata request independently so the previous official feed remains usable.
  const request = new AbortController()
  const cancel = () => request.abort()
  const timeout = window.setTimeout(cancel, 6500)
  controller.signal.addEventListener('abort', cancel, { once: true })
  try {
    if (controller.signal.aborted) cancel()
    const response = await fetch(`${SPOTLIGHT_FEED}?day=${day}`, {
      signal: request.signal,
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw new Error('Spotlight feed unavailable')
    const data = (await response.json()) as { day?: unknown; photos?: unknown }
    if (typeof data.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data.day) || !Array.isArray(data.photos)) {
      throw new Error('Invalid Spotlight feed')
    }
    const photos = data.photos.flatMap((photo: { landscape?: unknown; portrait?: unknown } | null) => {
      const landscape = spotlightImage(photo?.landscape)
      return landscape ? [{ landscape, portrait: spotlightImage(photo?.portrait) }] : []
    })
    if (!photos.length) throw new Error('Empty Spotlight feed')
    return { day: data.day, time: Date.now(), photos }
  } catch (error) {
    if (feed && !controller.signal.aborted) return { ...feed, time: Date.now() }
    throw error
  } finally {
    window.clearTimeout(timeout)
    controller.signal.removeEventListener('abort', cancel)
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
    const next = await loadSpotlightPhotos(feed, day, controller)
    onFeed(next)
    const photo = next.photos[offset % next.photos.length]
    const url = window.matchMedia('(orientation: portrait)').matches && photo.portrait ? photo.portrait : photo.landscape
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
