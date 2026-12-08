import { GlassCard } from '@/components/liquid-glass'
import { ArrowUpRightIcon } from '@/components/icons'
import { SiteIcon } from '@/components/SiteIcon'
import { controlOptics } from '@/lib/glassAppearance'
import type { Site } from '@/lib/types'
import { hostOf } from '@/lib/util'

export function SiteTile({ site }: { site: Site }) {
  return (
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      title={site.name}
      className="group block rounded-[24px] outline-none focus-visible:ring-2 focus-visible:ring-[#c6e5ff] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
    >
      <GlassCard
        data-glass-wallpaper-fallback=""
        tint={0.22}
        blur={1}
        optics={{ ...controlOptics, frostMix: 0.25, bendCurve: 10, saturation: 1.15 }}
        className="steph-glass h-full min-h-[90px] rounded-[24px] px-3 py-2.5 transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] group-hover:-translate-y-1 group-active:translate-y-0 group-active:scale-[0.985] sm:min-h-[94px] sm:px-3.5"
      >
        <div className="flex h-full flex-col justify-between gap-1.5">
          <div className="flex items-start justify-between">
            <span className="grid size-8 place-items-center overflow-hidden rounded-xl border border-white/70 bg-gradient-to-br from-white to-[#e5eef8] shadow-[0_3px_10px_rgba(3,21,47,.18)]">
              <SiteIcon site={site} className="size-[22px] object-contain" />
            </span>
            <ArrowUpRightIcon
              size={15}
              className="mt-0.5 text-white/45 transition group-hover:translate-x-px group-hover:-translate-y-px group-hover:text-white/80"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white [text-shadow:0_1px_2px_rgba(2,10,26,.65),0_2px_18px_rgba(2,10,26,.5)]">{site.name}</div>
            <div className="mt-0.5 truncate text-[11px] leading-tight text-white/70 [text-shadow:0_1px_2px_rgba(2,10,26,.6)]">{hostOf(site.url)}</div>
          </div>
        </div>
      </GlassCard>
    </a>
  )
}
