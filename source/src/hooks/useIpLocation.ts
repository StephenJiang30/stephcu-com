import { useEffect, useState } from 'react'

import type { IpInfo } from '@/lib/types'
import { toIpInfo } from '@/lib/util'

const ENDPOINTS = ['https://ipapi.co/json/', 'https://ipwho.is/']

export function useIpLocation() {
  const [info, setInfo] = useState<IpInfo | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()

    const run = async () => {
      for (const url of ENDPOINTS) {
        const timer = window.setTimeout(() => controller.abort(), 6500)
        try {
          const response = await fetch(url, { signal: controller.signal, cache: 'no-store' })
          if (!response.ok) throw new Error('请求失败')
          const data = (await response.json()) as Record<string, unknown>
          if (data.success === false || data.error) throw new Error('查询失败')
          const parsed = toIpInfo(data)
          if (!cancelled) setInfo(parsed)
          return
        } catch {
          // 网络不可用时尝试下一个接口。
        } finally {
          window.clearTimeout(timer)
        }
      }
      if (!cancelled) setFailed(true)
    }

    void run()
    return () => {
      cancelled = true
      controller.abort()
    }
  }, [])

  return { info, failed }
}
