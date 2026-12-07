import { useEffect, useState } from 'react'

/**
 * 只做本地能力判断，不发请求、不做设备指纹。
 * 结果写到 <html data-*> 上，和原页面保持一致（原生控件外观、安全区、键盘）。
 */
export function useDevice() {
  const [label, setLabel] = useState('')

  useEffect(() => {
    const root = document.documentElement
    const ua = navigator.userAgent || ''
    const touch = navigator.maxTouchPoints > 0
    const uaData = (navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }).userAgentData
    const platform = uaData?.platform || navigator.platform || ''
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Mac/.test(platform) && navigator.maxTouchPoints > 1)
    const ipad = /iPad/.test(ua) || (ios && !/iPhone|iPod/.test(ua))
    const android = /Android/i.test(ua) || platform === 'Android'
    const mobile = /Mobi|iPhone|iPod/i.test(ua) || uaData?.mobile === true
    const device = ipad || (android && !mobile) ? 'tablet' : ios || mobile ? 'phone' : 'desktop'
    const os = ios
      ? 'ios'
      : android
        ? 'android'
        : /Mac/i.test(platform)
          ? 'macos'
          : /Win/i.test(platform)
            ? 'windows'
            : /Linux/i.test(platform)
              ? 'linux'
              : 'other'
    const browser = /Edg|EdgiOS|EdgA/.test(ua)
      ? 'Edge'
      : /Firefox|FxiOS/.test(ua)
        ? 'Firefox'
        : /SamsungBrowser/.test(ua)
          ? 'Samsung Internet'
          : /Chrome|CriOS/.test(ua)
            ? 'Chrome'
            : /Safari/.test(ua)
              ? 'Safari'
              : '浏览器'

    root.dataset.device = device
    root.dataset.os = os
    root.dataset.controls = os === 'ios' || os === 'macos' ? 'platform' : 'web'
    root.dataset.input = touch ? 'touch' : 'mouse'

    const standalone = window.matchMedia('(display-mode: standalone)')
    const updateDisplay = () => {
      const nav = navigator as Navigator & { standalone?: boolean }
      root.dataset.display = nav.standalone === true || standalone.matches ? 'standalone' : 'browser'
    }
    updateDisplay()
    standalone.addEventListener?.('change', updateDisplay)

    const name = ipad ? 'iPad' : ios ? 'iPhone' : android ? 'Android' : 'Desktop'
    setLabel(`${name} · ${browser}`)

    return () => standalone.removeEventListener?.('change', updateDisplay)
  }, [])

  return label
}
