import { useCallback, useEffect, useRef, useState } from 'react'

import { DEFAULT_WALLPAPER_SOURCE, STORAGE, WALLPAPER_IDS } from '@/lib/defaults'
import type { WallpaperId, WallpaperSettings } from '@/lib/types'
import { shanghaiDay, storageGet, storageSet } from '@/lib/util'
import { resolveWallpaperUrl, type SpotlightFeed } from '@/lib/wallpaper'

const OFFSET_KEYS = ['spotlight', 'unsplash', 'picsum', 'nasa'] as const

export function readWallpaperSettings(): WallpaperSettings {
  let value: Partial<WallpaperSettings> | undefined
  try {
    value = JSON.parse(storageGet(STORAGE.wallpaper) ?? 'null') ?? undefined
  } catch {
    value = undefined
  }
  const source = WALLPAPER_IDS.includes(value?.source as WallpaperId)
    ? (value?.source as WallpaperId)
    : DEFAULT_WALLPAPER_SOURCE
  const offsets: Record<string, number> = {}
  for (const id of OFFSET_KEYS) {
    const offset = value?.offsets?.[id]
    offsets[id] = Number.isInteger(offset) && (offset as number) >= 0 && (offset as number) < 1000000 ? (offset as number) : 0
  }
  return { source, offsets }
}

export type WallpaperStatus = 'loading' | 'ready' | 'fallback'

/**
 * 壁纸的全部行为：每日按中国时区更新、按来源取图、失败保留原图、偏好写入 localStorage。
 * 与原页面的逻辑一一对应。
 */
export function useWallpaper() {
  const [settings, setSettingsState] = useState<WallpaperSettings>(readWallpaperSettings)
  const [image, setImage] = useState('')
  const [status, setStatus] = useState<WallpaperStatus>('loading')
  const [day, setDay] = useState(() => shanghaiDay())
  const [creditState, setCreditState] = useState<'loading' | 'ready' | 'fallback'>('loading')

  const settingsRef = useRef(settings)
  const feedRef = useRef<SpotlightFeed>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const tokenRef = useRef(0)
  const loadedKeyRef = useRef('')
  const pendingKeyRef = useRef('')
  const lastAttemptRef = useRef(0)

  const setSettings = useCallback((next: WallpaperSettings, persist = true) => {
    settingsRef.current = next
    setSettingsState(next)
    if (persist) storageSet(STORAGE.wallpaper, JSON.stringify(next))
  }, [])

  const refresh = useCallback(
    async (force = false) => {
      const current = settingsRef.current
      const id = current.source
      const today = shanghaiDay()
      const offset = current.offsets[id] ?? 0
      const key = id === 'gradient' ? id : `${id}:${today}:${offset}`
      const spotlightDue = id === 'spotlight' && feedRef.current?.day !== today &&
        (!feedRef.current || Date.now() - feedRef.current.time >= 120000)

      if (!force && (document.hidden || (!spotlightDue && loadedKeyRef.current === key) || pendingKeyRef.current === key)) return
      if (!force && Date.now() - lastAttemptRef.current < 60000) return

      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller
      pendingKeyRef.current = key
      lastAttemptRef.current = Date.now()
      const token = ++tokenRef.current

      const keepSpotlight = id === 'spotlight' && loadedKeyRef.current.startsWith('spotlight:')
      if (loadedKeyRef.current !== key && !keepSpotlight) {
        setImage('')
        loadedKeyRef.current = ''
      }
      setDay(today)

      if (id === 'gradient') {
        loadedKeyRef.current = key
        pendingKeyRef.current = ''
        setStatus('ready')
        setCreditState('ready')
        return
      }

      setStatus('loading')
      setCreditState('loading')
      try {
        const url = await resolveWallpaperUrl(id, offset, today, controller, feedRef.current, (next) => {
          feedRef.current = next
        })
        if (token !== tokenRef.current) return
        if (today !== shanghaiDay()) throw new Error('Day changed')
        loadedKeyRef.current = key
        setImage(url)
        setStatus('ready')
        setCreditState('ready')
      } catch {
        if (token !== tokenRef.current) return
        if (loadedKeyRef.current === key || keepSpotlight) {
          setStatus('ready')
          setCreditState('ready')
        } else {
          setImage('')
          setStatus('fallback')
          setCreditState('fallback')
        }
      } finally {
        if (token === tokenRef.current) pendingKeyRef.current = ''
      }
    },
    [],
  )

  /** 换一张：bing 只有当天一张，渐变不需要。 */
  const next = useCallback(() => {
    const current = settingsRef.current
    const id = current.source
    if (id !== 'bing' && id !== 'gradient') {
      setSettings({
        ...current,
        offsets: { ...current.offsets, [id]: ((current.offsets[id] ?? 0) + 1) % 1000000 },
      })
    }
    void refresh(true)
  }, [refresh, setSettings])

  const choose = useCallback(
    (source: WallpaperId) => {
      const current = settingsRef.current
      if (!WALLPAPER_IDS.includes(source)) return false
      const persist = (() => {
        try {
          const value = JSON.stringify({ ...current, source })
          localStorage.setItem(STORAGE.wallpaper, value)
          return localStorage.getItem(STORAGE.wallpaper) === value
        } catch {
          return false
        }
      })()
      setSettings({ ...current, source }, false)
      void refresh(true)
      return persist
    },
    [refresh, setSettings],
  )

  useEffect(() => {
    void refresh()
    const onVisible = () => {
      if (!document.hidden) void refresh()
    }
    const onFocus = () => void refresh()
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE.wallpaper && event.key !== null) return
      const nextSettings = readWallpaperSettings()
      setSettings(nextSettings, false)
      void refresh(true)
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    window.addEventListener('storage', onStorage)
    const timer = window.setInterval(() => void refresh(), 60000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('storage', onStorage)
      window.clearInterval(timer)
      controllerRef.current?.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { settings, image, status, day, creditState, refresh, next, choose }
}
