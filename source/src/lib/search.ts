import type { EngineId } from './types'

let jsonpSequence = 0

function suggestionEndpoint(engine: EngineId, query: string, callback: string): string {
  let url: URL
  if (engine === 'baidu') {
    url = new URL('https://suggestion.baidu.com/su')
    url.search = new URLSearchParams({ wd: query, cb: callback, ie: 'utf-8' }).toString()
  } else if (engine === 'google') {
    url = new URL('https://suggestqueries.google.com/complete/search')
    url.search = new URLSearchParams({
      client: 'chrome',
      hl: 'zh-CN',
      q: query,
      callback,
      ie: 'UTF-8',
      oe: 'UTF-8',
    }).toString()
  } else {
    url = new URL('https://api.bing.com/osjson.aspx')
    url.search = new URLSearchParams({ query, market: 'zh-CN', JsonType: 'callback', JsonCallback: callback }).toString()
  }
  return url.href
}

/**
 * 与三个搜索引擎原生的 JSONP 联想接口通信：不经过任何代理，file:// 下也能用。
 * signal 中止时立即 reject，脚本标签一并移除。
 */
export function requestSuggestions(
  engine: EngineId,
  query: string,
  signal: AbortSignal,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const callback = `__stephcuSuggest_${Date.now()}_${++jsonpSequence}`
    const script = document.createElement('script')
    let settled = false
    let timer = 0
    const w = window as unknown as Record<string, unknown>

    const finish = (error: Error | null, data?: unknown) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      signal.removeEventListener('abort', abort)
      script.remove()
      script.onerror = script.onload = null
      // 被取消的脚本可能仍会到达，留一个短期无害的空回调。
      w[callback] = () => {}
      window.setTimeout(() => {
        delete w[callback]
      }, 60000)
      if (error) reject(error)
      else resolve(data)
    }
    const abort = () => finish(new DOMException('Aborted', 'AbortError'))

    w[callback] = (data: unknown) => finish(null, data)
    script.async = true
    script.charset = 'utf-8'
    script.referrerPolicy = 'no-referrer'
    script.src = suggestionEndpoint(engine, query, callback)
    script.onerror = () => finish(new Error('联想接口不可用'))
    script.onload = () => {
      if (!settled) finish(new Error('联想接口返回格式异常'))
    }
    timer = window.setTimeout(() => finish(new Error('联想请求超时')), 6000)
    signal.addEventListener('abort', abort, { once: true })
    if (signal.aborted) abort()
    else document.head.appendChild(script)
  })
}

export function suggestionsFrom(engine: EngineId, data: unknown): string[] {
  const raw =
    engine === 'baidu'
      ? (data as { s?: unknown })?.s
      : Array.isArray(data)
        ? (data as unknown[])[1]
        : undefined
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const items: string[] = []
  for (const value of raw) {
    if (typeof value !== 'string') continue
    const text = value.trim()
    if (!text || text.length > 200 || seen.has(text)) continue
    seen.add(text)
    items.push(text)
    if (items.length >= 10) break
  }
  return items
}

/**
 * 完整的 host 才当作网址，避免把任何非空字符串都当链接。
 * 返回 null：不是网址（应当搜索）。
 */
export function directUrl(value: string): string | null {
  const text = String(value || '').trim()
  if (!text || /[\s\\\u0000-\u001f\u007f]/u.test(text)) return null
  const explicit = /^https?:\/\//i.test(text)
  const rest = text.replace(/^https?:\/\//i, '').replace(/^\/\//, '')
  const authority = rest.split(/[/?#]/, 1)[0]
  if (!authority || authority.includes('@')) return null
  const match = authority.match(/^(\[[0-9a-f:.]+\]|[^:]+)(?::(\d{1,5}))?$/i)
  if (!match || (match[2] && (+match[2] < 1 || +match[2] > 65535))) return null
  const rawHost = match[1]
  const ipv4 =
    /^(?:0|[1-9]\d{0,2})(?:\.(?:0|[1-9]\d{0,2})){3}$/.test(rawHost) &&
    rawHost.split('.').every((part) => +part <= 255)
  if (/^[\d.]+$/.test(rawHost) && !ipv4) return null
  try {
    const local =
      ipv4 || rawHost.startsWith('[') || /^localhost$/i.test(rawHost) || /\.localhost$/i.test(rawHost)
    const url = new URL(explicit ? text : `${local ? 'http' : 'https'}://${rest}`)
    if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null
    const host = url.hostname
    // 拒绝会被 URL 解析器悄悄改写的十六进制/简写 IPv4。
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host) && !ipv4) return null
    if (!local) {
      if (host.length > 253) return null
      const labels = host.split('.')
      if (!labels.every((label) => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))) return null
      if (
        !explicit &&
        (labels.length < 2 || !/^(?:[a-z]{2,63}|xn--[a-z\d-]+)$/i.test(labels.at(-1) ?? ''))
      )
        return null
    }
    return url.href
  } catch {
    return null
  }
}
