import { useCallback, useEffect, useState } from 'react'

import { STORAGE } from '@/lib/defaults'
import type { Site } from '@/lib/types'
import { isIconUrl, isHttpUrl, normalizeIconUrl, normalizeUrl, storageGet, storageSet } from '@/lib/util'

function sanitize(input: unknown): Site[] | null {
  if (!Array.isArray(input)) return null
  return input
    .map((item: Partial<Site>) => ({
      id: String(item.id || ''),
      name: String(item.name || '').trim(),
      url: normalizeUrl(item.url),
      icon: item.icon && isIconUrl(normalizeIconUrl(item.icon)) ? normalizeIconUrl(item.icon) : '',
    }))
    .filter((item) => item.id && item.name && isHttpUrl(item.url))
}

export function readSites(): Site[] | null {
  const raw = storageGet(STORAGE.sites)
  if (!raw) return null
  try {
    return sanitize(JSON.parse(raw))
  } catch {
    return null
  }
}

export function useSites(defaults: Site[]) {
  const [sites, setSites] = useState<Site[]>(() => readSites() ?? defaults)

  const commit = useCallback((next: Site[]) => {
    setSites(next)
    storageSet(STORAGE.sites, JSON.stringify(next))
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE.sites && event.key !== null) return
      setSites(readSites() ?? defaults)
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [defaults])

  return { sites, commit }
}
