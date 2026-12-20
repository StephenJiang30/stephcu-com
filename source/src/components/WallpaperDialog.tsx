import type { CSSProperties } from 'react'

import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { controlOptics, panelOptics } from '@/lib/glassAppearance'
import { CheckIcon } from '@/components/icons'
import { DEFAULT_WALLPAPER_SOURCE, WALLPAPER_IDS, WALLPAPER_SOURCES } from '@/lib/defaults'
import type { WallpaperId } from '@/lib/types'

const SWATCH: Record<WallpaperId, CSSProperties> = {
  spotlight: {
    background:
      'linear-gradient(150deg, transparent 45%, #526c7a 46% 63%, #183f55 64%), linear-gradient(#83c5dc 50%, #94c8bd)',
  },
  bing: {
    background:
      'linear-gradient(150deg, transparent 45%, #385d61 46% 64%, #1e414b 65%), linear-gradient(#86bdce, #c2d8d6)',
  },
  unsplash: {
    background:
      'linear-gradient(35deg, #163f43 30%, transparent 31%), linear-gradient(145deg, transparent 40%, #657e8d 41% 62%, #d4dee1 63% 68%, #859fa7 69%), #b9cfd5',
  },
  picsum: {
    background:
      'linear-gradient(160deg, transparent 50%, #7d7662 51% 70%, #444d40 71%), linear-gradient(#d6b89c, #b3bbc0)',
  },
  nasa: {
    background:
      'radial-gradient(ellipse at 60% 65%, #b887a6 0, #795f9666 27%, transparent 55%), radial-gradient(circle at 30% 30%, #fff 1%, transparent 3%), radial-gradient(circle at 73% 34%, #fff 1%, transparent 3%), #18213f',
  },
  gradient: { background: 'linear-gradient(135deg, #376e79, #314a70 55%, #70618d)' },
}

export function WallpaperDialog({
  open,
  onOpenChange,
  source,
  onChoose,
  savingSupported,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  source: WallpaperId
  onChoose: (id: WallpaperId) => void
  savingSupported: boolean
}) {
  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent tint={0.56} blur={4} optics={panelOptics} className="steph-glass steph-glass-panel w-[min(34rem,calc(100vw-2rem))]">
        <GlassDialogTitle className="text-[22px] font-semibold tracking-tight">选择你的风景</GlassDialogTitle>
        <GlassDialogDescription className="mt-1 text-[13px] text-white/60">
          为每一次打开，换一种心情。
        </GlassDialogDescription>

        <div role="radiogroup" aria-label="背景图片源" className="mt-5 grid min-h-0 gap-2.5 overflow-y-auto">
          {WALLPAPER_IDS.map((id) => {
            const active = source === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                data-glass-host=""
                onClick={() => onChoose(id)}
                className="steph-glass flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition"
              >
                <GlassLayer material="clear" tint={active ? 0.46 : 0.3} optics={controlOptics} swell={false} />
                <span
                  aria-hidden
                  className="size-11 shrink-0 rounded-xl border border-white/20 shadow-inner"
                  style={SWATCH[id]}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-white/90">
                    {WALLPAPER_SOURCES[id].name}
                    {id === DEFAULT_WALLPAPER_SOURCE && (
                      <span className="rounded bg-white/10 px-1.5 py-px text-[9px] text-white/60">默认</span>
                    )}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-white/50">
                    {WALLPAPER_SOURCES[id].hint}
                  </span>
                </span>
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full border transition ${
                    active ? 'border-white/70 bg-white text-[#16354f]' : 'border-white/25 text-transparent'
                  }`}
                >
                  <CheckIcon size={12} />
                </span>
              </button>
            )
          })}
        </div>

        <GlassDialogFooter className="mt-5 flex-col items-stretch gap-2">
          <p className="text-[11px] leading-relaxed text-white/60">
            {savingSupported
              ? '选择后自动保存，下次打开继续使用。'
              : '当前浏览器无法保存偏好，本次切换仍然有效。请允许此网站使用本地存储。'}
          </p>
          <div className="flex justify-end">
            <GlassDialogClose variant="quiet" data-glass-host="" className="steph-glass">
              <GlassLayer material="clear" tint={0.34} optics={controlOptics} swell={false} />
              完成
            </GlassDialogClose>
          </div>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  )
}
