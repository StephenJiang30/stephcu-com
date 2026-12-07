import { useEffect, useMemo, useState } from 'react'

import type { Site } from '@/lib/types'
import { builtinIconFor, iconCandidates, isEmbeddedIcon, makeLetterIcon } from '@/lib/util'

/**
 * 图标优先级：本地图标 → 内置图标 → 字母兜底 → 站内 favicon → iowen 接口。
 * 与原页面一致：先显示本地图标，断网或接口挂起也不会出现空白。
 */
export function SiteIcon({ site, className = '' }: { site: Site; className?: string }) {
  const fallback = useMemo(
    () => builtinIconFor(site.url) || makeLetterIcon(site.name),
    [site.url, site.name],
  )
  const [src, setSrc] = useState(() => (isEmbeddedIcon(site.icon) ? site.icon : fallback))

  useEffect(() => {
    let cancelled = false
    let timer = 0
    let probe: HTMLImageElement | null = null

    if (isEmbeddedIcon(site.icon)) {
      setSrc(site.icon)
      return
    }
    setSrc(fallback)

    const candidates = iconCandidates(site)
    let index = 0
    const next = () => {
      if (cancelled || index >= candidates.length) return
      const candidate = candidates[index++]
      probe = new Image()
      probe.referrerPolicy = 'no-referrer'
      const cleanup = () => {
        window.clearTimeout(timer)
        if (probe) probe.onload = probe.onerror = null
      }
      const fail = () => {
        cleanup()
        next()
      }
      timer = window.setTimeout(fail, 3500)
      probe.onload = () => {
        cleanup()
        if (!probe || !probe.naturalWidth) {
          next()
          return
        }
        if (!cancelled) setSrc(candidate)
      }
      probe.onerror = fail
      probe.src = candidate
    }
    next()

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      if (probe) probe.onload = probe.onerror = null
    }
  }, [site.url, site.name, site.icon, fallback, site])

  return (
    <img
      src={src}
      alt=""
      className={className}
      referrerPolicy="no-referrer"
      loading="lazy"
      decoding="async"
      onError={() => setSrc(fallback)}
    />
  )
}
