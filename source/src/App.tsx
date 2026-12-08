import { useCallback, useEffect, useRef, useState } from 'react'

import { SearchBar } from '@/components/SearchBar'
import { SiteTile } from '@/components/SiteTile'
import { SitesDialog } from '@/components/SitesDialog'
import { WallpaperDialog } from '@/components/WallpaperDialog'
import { GlassButton } from '@/components/liquid-glass'
import { GlassBackdropReadable } from '@/components/liquid-glass/glass-availability'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { imageCopy } from '@/components/liquid-glass/dom-snapshot'
import { GlassToaster } from '@/components/liquid-glass/glass-toast'
import { toast } from '@/components/liquid-glass/glass-toast'
import { GlobeIcon, ImageIcon, PencilIcon, RefreshIcon } from '@/components/icons'
import { useDevice } from '@/hooks/useDevice'
import { useIpLocation } from '@/hooks/useIpLocation'
import { useSites } from '@/hooks/useSites'
import { useWallpaper } from '@/hooks/useWallpaper'
import { DEFAULT_SITES, ENGINES, ENGINE_IDS, STORAGE, WALLPAPER_SOURCES } from '@/lib/defaults'
import { controlOptics } from '@/lib/glassAppearance'
import { LOGO_SRC } from '@/lib/logo'
import { directUrl } from '@/lib/search'
import type { EngineId, WallpaperId } from '@/lib/types'
import { storageGet, storageSet } from '@/lib/util'

function readEngine(): EngineId {
  const raw = storageGet(STORAGE.engine)
  return ENGINE_IDS.includes(raw as EngineId) ? (raw as EngineId) : 'bing'
}

export default function App() {
  const deviceLabel = useDevice()
  const { sites, commit } = useSites(DEFAULT_SITES)
  const { settings, image, status, day, creditState, next, choose } = useWallpaper()
  const { info: ip, failed: ipFailed } = useIpLocation()

  const [engine, setEngine] = useState<EngineId>(readEngine)
  const [wallpaperOpen, setWallpaperOpen] = useState(false)
  const [sitesOpen, setSitesOpen] = useState(false)
  const [glow, setGlow] = useState(false)
  const [savedPreference, setSavedPreference] = useState(true)
  const [readableImage, setReadableImage] = useState('')

  const searchRef = useRef<HTMLDivElement | null>(null)
  const glowTimer = useRef(0)

  useEffect(() => {
    storageSet(STORAGE.engine, engine)
  }, [engine])

  useEffect(() => {
    if (!image) return
    // Reuse the renderer's CORS copy without changing the visible wallpaper request.
    const copy = imageCopy(image)
    const loaded = () => setReadableImage(image)
    if (copy.complete && copy.naturalWidth > 0) loaded()
    copy.addEventListener('load', loaded)
    return () => copy.removeEventListener('load', loaded)
  }, [image])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== STORAGE.engine && event.key !== null) return
      const value = event.newValue as EngineId | null
      setEngine(value && ENGINE_IDS.includes(value) ? value : 'bing')
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // 按 / 聚焦搜索：和原页面一致，输入框或对话框里不抢焦点。
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey) return
      const active = document.activeElement as HTMLElement | null
      const tag = active?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || active?.isContentEditable) return
      if (document.querySelector('dialog[open]')) return
      event.preventDefault()
      searchRef.current?.querySelector<HTMLInputElement>('.steph-glass-search input')?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => () => window.clearTimeout(glowTimer.current), [])

  // 壁纸（或字体）到位后，让所有玻璃重新拍一次背景：玻璃在图片加载前已经拍过一次快照。
  const repaintGlass = useCallback(() => {
    window.dispatchEvent(new Event('scroll'))
    window.setTimeout(() => window.dispatchEvent(new Event('scroll')), 120)
    window.setTimeout(() => window.dispatchEvent(new Event('scroll')), 600)
  }, [])

  // 壁纸到位后让玻璃重新取景：它可能在图片加载前已经拍过快照。
  useEffect(() => {
    if (image) repaintGlass()
  }, [image, repaintGlass])

  useEffect(() => {
    // 首屏字体与壁纸都可能晚到，统一补一次重绘。
    const timer = window.setTimeout(repaintGlass, 1200)
    return () => window.clearTimeout(timer)
  }, [repaintGlass])

  const showGlow = () => {
    window.clearTimeout(glowTimer.current)
    setGlow(true)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    glowTimer.current = window.setTimeout(() => setGlow(false), reduced ? 2400 : 8000)
  }

  const runSearch = useCallback((text: string, id: EngineId) => {
    const value = text.trim()
    if (!value) return
    const dest = directUrl(value) ?? `${ENGINES[id].action}?${ENGINES[id].name}=${encodeURIComponent(value)}`
    window.open(dest, '_blank', 'noopener,noreferrer')
  }, [])

  const pickWallpaper = (id: WallpaperId) => {
    const saved = choose(id)
    setSavedPreference(saved)
    toast(saved ? `已选用${WALLPAPER_SOURCES[id].name}，下次打开继续使用` : '已切换；当前浏览器无法保存偏好')
  }

  const source = WALLPAPER_SOURCES[settings.source]
  const badge =
    status === 'loading'
      ? `正在加载 · ${source.name}`
      : status === 'fallback'
        ? `${source.name} · 暂不可用`
        : settings.source === 'gradient'
          ? source.name
          : `${source.name} · ${day.slice(5).replace('-', '.')}`

  const page = (
    <div
      className="relative min-h-dvh bg-[#182d43] bg-cover bg-center"
      style={{
        backgroundImage: image
          ? `url("${image}")`
          : 'radial-gradient(ellipse at 78% 8%, #728aba 0, transparent 55%), radial-gradient(ellipse at 6% 56%, #366e79 0, transparent 54%), radial-gradient(ellipse at 84% 92%, #645e88 0, transparent 58%), linear-gradient(145deg, #233c58, #132e43 55%, #1b233c)',
      }}
    >

      {/* 背景：普通定位的图层（不能是 fixed），玻璃才能把它拍进快照 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#182d43] bg-cover bg-center"
        style={
          image
            ? undefined
            : {
                backgroundImage:
                  'radial-gradient(ellipse at 78% 8%, #728aba 0, transparent 55%), radial-gradient(ellipse at 6% 56%, #366e79 0, transparent 54%), radial-gradient(ellipse at 84% 92%, #645e88 0, transparent 58%), linear-gradient(145deg, #233c58, #132e43 55%, #1b233c)',
              }
        }
      >
        {image && (
          <img
            key={image}
            src={image}
            alt=""
            referrerPolicy="no-referrer"
            onLoad={repaintGlass}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(4,19,36,.33),rgba(6,20,41,.31)_35%,rgba(6,19,36,.5))]" />
      </div>

      <div data-glass-skip="" className="relative mx-auto w-full max-w-[1120px] px-4 pb-8 sm:px-6 lg:px-10">
        <header className="flex min-h-16 items-center justify-between gap-3 sm:gap-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              data-glass-host=""
              onClick={showGlow}
              aria-label="点亮四周流光"
              title="点亮四周流光"
              className="steph-glass grid size-9 shrink-0 place-items-center rounded-full p-[3px] transition active:scale-95"
            >
              <GlassLayer material="clear" tint={0.12} optics={controlOptics} swell={false} />
              <img src={LOGO_SRC} alt="" className="size-full rounded-full bg-white object-contain" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-[18px] font-semibold leading-tight tracking-tight sm:text-[20px]">
                Stephcu
              </h1>
              <span className="block truncate text-[9px] font-medium tracking-[0.045em] text-white/55 sm:text-[10px]">
                {deviceLabel || 'SPACE'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <span className="hidden items-center gap-1.5 text-[11px] text-white/75 [text-shadow:0_1px_3px_rgba(2,10,26,.6)] md:inline-flex">
              <span className="size-1.5 rounded-full bg-[#d0ebff] shadow-[0_0_10px_rgba(204,233,255,.45)]" />
              {badge}
            </span>
            <GlassButton
              size="md" iconPosition="start" tint={0.25}
              className="steph-glass !px-3.5 sm:!px-5"
              icon={<ImageIcon size={16} />}
              onClick={() => setWallpaperOpen(true)}
              aria-label="选择背景图片源"
            >
              <span className="hidden sm:inline">背景</span>
            </GlassButton>
            <GlassButton
              size="md" iconPosition="start" tint={0.25}
              className="steph-glass w-10 !px-0"
              icon={<RefreshIcon size={16} />}
              onClick={next}
              aria-label="刷新壁纸"
              disabled={settings.source === 'gradient'}
            />
            <GlassButton
              size="md" iconPosition="start" tint={0.25}
              className="steph-glass !px-3.5 sm:!px-5"
              icon={<PencilIcon size={16} />}
              onClick={() => setSitesOpen(true)}
              aria-label="管理站点"
            >
              <span className="hidden sm:inline">管理站点</span>
            </GlassButton>
          </div>
        </header>

        <section className="mx-auto max-w-[880px] pb-3 pt-3 text-center">
          <span className="text-[9px] font-medium tracking-[0.2em] text-white/55 sm:text-[10px] sm:tracking-[0.23em]">
            YOUR EVERYDAY LAUNCHPAD
          </span>
          <h2 className="mt-2 text-balance font-semibold leading-[1.16] tracking-[-.035em] text-white [font-size:clamp(32px,8.5vw,52px)]">
            心系生活<em className="not-italic text-white/85">每一程</em>
          </h2>
          <p className="mt-1.5 text-[13px] text-white/70 sm:text-sm">Caring for every journey</p>
        </section>

        <section aria-label="网页搜索" className="mx-auto w-full max-w-[720px]">
          <SearchBar engine={engine} onEngine={setEngine} inputRef={searchRef} onSearch={runSearch} />
          <p className="mt-2 hidden text-center text-[10px] text-white/60 [text-shadow:0_1px_3px_rgba(2,10,26,.6)] sm:block">
            按 <kbd className="rounded border border-white/20 bg-white/10 px-1 py-px">/</kbd> 开始搜索 · ↑↓
            选择联想词 · 输入网址后回车直达
          </p>
        </section>

        <section aria-labelledby="siteTitle" className="mt-4">
          <div className="mb-2.5 flex items-end justify-between gap-4 px-1">
            <div>
              <span className="block text-[9px] leading-tight font-medium tracking-[0.19em] text-white/55">YOUR FAVORITES</span>
              <h2
                id="siteTitle"
                className="mt-1 text-[21px] font-semibold leading-tight tracking-[-.02em] text-white sm:text-[23px]"
              >
                快捷入口
              </h2>
            </div>
            <span className="pb-0.5 text-[11px] text-white/50">{sites.length} 个站点</span>
          </div>

          <div className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:gap-2.5 md:grid-cols-4 lg:grid-cols-5">
            {sites.map((site) => (
              <SiteTile key={site.id} site={site} />
            ))}
            {!sites.length && (
              <p className="col-span-full rounded-3xl border border-dashed border-white/20 px-6 py-10 text-center text-sm text-white/55">
                还没有快捷入口，点击右上角的“管理站点”添加。
              </p>
            )}
          </div>
        </section>

        <footer className="mt-6 flex flex-col gap-1.5 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/60 [text-shadow:0_1px_3px_rgba(2,10,26,.6)] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <span className="flex flex-wrap items-center gap-2">
            <span>Stephcu</span>
            <span className="inline-flex items-center gap-1">
              <GlobeIcon size={12} />
              {ipFailed ? (
                'IP 信息暂不可用'
              ) : ip ? (
                <>
                  <span>{ip.region}</span>
                  <a
                    href="https://ip.skk.moe/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tabular-nums underline-offset-2 hover:text-white/80 hover:underline"
                  >
                    {ip.ip}
                  </a>
                </>
              ) : (
                '正在获取 IP…'
              )}
            </span>
          </span>
          <span>
            {creditState === 'ready' ? '背景来自 ' : '背景选用 '}
            {source.link ? (
              <a
                href={source.link}
                target="_blank"
                rel="noopener noreferrer"
                className="underline-offset-2 hover:text-white/80 hover:underline"
              >
                {source.name}
              </a>
            ) : (
              source.name
            )}
            {settings.source === 'nasa' && creditState === 'ready' && ' · NASA / ESA / CSA / STScI / JPL-Caltech'}
            {settings.source === 'spotlight' && creditState === 'ready' && ' · Microsoft'}
            {creditState === 'fallback' && ' · 暂不可用，显示渐变'}
            {' · 偏好保存在当前浏览器'}
          </span>
        </footer>
      </div>

      <WallpaperDialog
        open={wallpaperOpen}
        onOpenChange={setWallpaperOpen}
        source={settings.source}
        onChoose={pickWallpaper}
        savingSupported={savedPreference}
      />

      <SitesDialog
        open={sitesOpen}
        onOpenChange={setSitesOpen}
        sites={sites}
        onCommit={commit}
        onReset={() => DEFAULT_SITES.map((site) => ({ ...site }))}
      />

      <GlassToaster side="bottom" align="center" labels={{ less: '收起', clear: '全部清除' }} />

      <div aria-hidden className={`intelligence-glow ${glow ? 'is-active' : ''}`} onClick={() => setGlow(false)}>
        <span className="intelligence-glow-halo" />
      </div>
    </div>
  )

  return <GlassBackdropReadable value={!image || readableImage === image}>{page}</GlassBackdropReadable>
}
