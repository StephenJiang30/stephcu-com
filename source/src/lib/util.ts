import { BUILTIN_ICONS } from './icons'
import type { IpInfo, Site } from './types'

export function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function storageSet(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // 某些浏览器在 file:// 或隐私模式下会禁用本地存储。
  }
}

export function normalizeUrl(value: unknown): string {
  const text = String(value ?? '').trim()
  if (!text) return ''
  return /^https?:\/\//i.test(text) ? text : `https://${text}`
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export function builtinIconFor(url: string): string {
  return BUILTIN_ICONS[hostOf(url)] || ''
}

const EMBEDDED = /^data:image\/(?:png|jpeg|gif|webp|x-icon|vnd\.microsoft\.icon);base64,[A-Za-z0-9+/]+={0,2}$/i

export function isEmbeddedIcon(value: string): boolean {
  return EMBEDDED.test(value)
}

export function normalizeIconUrl(value: unknown): string {
  const text = String(value ?? '').trim()
  return isEmbeddedIcon(text) ? text : normalizeUrl(text)
}

export function isIconUrl(value: string): boolean {
  return isEmbeddedIcon(value) || isHttpUrl(value)
}

export function makeLetterIcon(name: string): string {
  const letter = (String(name).trim()[0] || 'S').toUpperCase().replace(/[<>&"']/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#6aa8ff"/><stop offset="1" stop-color="#4a5fe8"/></linearGradient></defs><rect width="64" height="64" rx="18" fill="url(#g)"/><text x="32" y="41" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Helvetica Neue,Arial,sans-serif" font-size="30" font-weight="700" fill="white">${letter}</text></svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

/** 内置图标已覆盖的站点，不再请求远程 favicon。 */
export function iconCandidates(site: Site): string[] {
  const out: string[] = []
  if (site.icon && isHttpUrl(site.icon)) out.push(site.icon)
  if (!builtinIconFor(site.url)) {
    try {
      const url = new URL(site.url)
      out.push(`${url.origin}/favicon.ico`)
      out.push(`https://api.iowen.cn/favicon/${url.hostname}.png`)
    } catch {
      /* 非法 URL 交给上层过滤 */
    }
  }
  return [...new Set(out)]
}

export function flagFor(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return '🌐'
  return [...code]
    .map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0)))
    .join('')
}

export function regionNameOf(code: string, fallback: string): string {
  if (/^[A-Z]{2}$/.test(code) && typeof Intl.DisplayNames === 'function') {
    try {
      return new Intl.DisplayNames(['zh-CN'], { type: 'region' }).of(code) || fallback
    } catch {
      return fallback
    }
  }
  return fallback
}

export function toIpInfo(data: Record<string, unknown>): IpInfo {
  const ip = String(data.ip ?? '').trim()
  const code = String(data.country_code ?? data.country ?? '').toUpperCase()
  if (!ip || ip.length > 45 || !/^[0-9a-fA-F:.]+$/.test(ip)) throw new Error('无效 IP')
  const fallback = String(data.country_name ?? data.country ?? '未知地区')
  return { ip, region: regionNameOf(code, fallback), flag: flagFor(code) }
}

/** 按中国标准时间取当天日期，避免跨时区换壁纸。 */
export function shanghaiDay(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function createId(): string {
  return crypto?.randomUUID?.() ?? `site-${Date.now()}-${Math.random().toString(16).slice(2)}`
}
