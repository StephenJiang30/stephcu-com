import { useRef, useState } from 'react'

import baiduLogo from '@/assets/baidu.png'
import bingLogo from '@/assets/bing.svg'
import googleLogo from '@/assets/google.png'
import { GlassButton, GlassTabs } from '@/components/liquid-glass'
import {
  GlassSearch,
  type GlassSearchItem,
  type GlassSearchLayer,
} from '@/components/liquid-glass/glass-search'
import { SearchIcon } from '@/components/icons'
import { ENGINES, ENGINE_IDS } from '@/lib/defaults'
import { controlOptics } from '@/lib/glassAppearance'
import { directUrl, requestSuggestions, suggestionsFrom } from '@/lib/search'
import type { EngineId } from '@/lib/types'

const ENGINE_LOGO: Record<EngineId, string> = {
  bing: bingLogo,
  google: googleLogo,
  baidu: baiduLogo,
}

const SEARCH_GLASS_TINT = 0.24
const SEARCH_GLASS_OPTICS = { ...controlOptics, frostMix: 0.25 }

function EngineLogo({ engine }: { engine: EngineId }) {
  return <img src={ENGINE_LOGO[engine]} alt="" className="size-[18px] shrink-0 rounded-[5px] bg-white object-contain p-0.5 sm:size-5" />
}

export function SearchBar({
  engine,
  onEngine,
  inputRef,
  onSearch,
}: {
  engine: EngineId
  onEngine: (engine: EngineId) => void
  inputRef: React.RefObject<HTMLDivElement | null>
  onSearch: (text: string, engine: EngineId) => void
}) {
  const [query, setQuery] = useState('')
  const queryRef = useRef('')
  const handledRef = useRef(false)
  const engineRef = useRef(engine)
  engineRef.current = engine

  const submit = (text: string) => {
    const value = text.trim()
    if (!value) return
    onSearch(value, engineRef.current)
  }

  const layer: GlassSearchLayer = {
    value: engine,
    label: ENGINES[engine].label,
    icon: <EngineLogo engine={engine} />,
    search: async (text, signal): Promise<GlassSearchItem[]> => {
      // 网址直接交给回车处理，不请求联想词。
      if (!text || directUrl(text)) return []
      const data = await requestSuggestions(engine, text, signal)
      return suggestionsFrom(engine, data).map((value) => ({ value, label: value }))
    },
  }

  return (
    <div
      ref={inputRef}
      className="flex w-full flex-col items-center gap-2"
      onKeyDownCapture={(event) => {
        if (event.key !== 'Enter') return
        handledRef.current = false
        // GlassSearch 先处理（选中联想词）；没处理就当作直接搜索。
        window.setTimeout(() => {
          if (!handledRef.current) submit(queryRef.current || query)
        }, 0)
      }}
    >
      <GlassTabs<EngineId>
        aria-label="选择搜索引擎"
        options={ENGINE_IDS.map((id) => ({
          value: id,
          label: ENGINES[id].label,
          icon: <EngineLogo engine={id} />,
        }))}
        value={engine}
        onValueChange={(value) => onEngine(value)}
        size="md"
        className="steph-glass-tabs [&_button]:!text-white [&_span]:[text-shadow:0_1px_3px_rgba(2,10,26,.55)]"
        highlightClassName="steph-glass-selection"
        keepContentVisible
        trackGlass={{ tint: SEARCH_GLASS_TINT, optics: SEARCH_GLASS_OPTICS }}
      />

      <div className="flex w-full items-center gap-2.5">
        <GlassSearch
          key={engine}
          label="搜索网页"
          placeholder={ENGINES[engine].placeholder}
          className="steph-glass-search w-full"
          layers={[layer]}
          tint={SEARCH_GLASS_TINT}
          blur={0}
          optics={SEARCH_GLASS_OPTICS}
          spring
          onLayerChange={(value) => {
            if (value) onEngine(value as EngineId)
          }}
          onQueryChange={(value) => {
            queryRef.current = value
            setQuery(value)
          }}
          onAction={(item) => {
            handledRef.current = true
            submit(item.value)
          }}
          empty={<span>没有匹配的联想词，按回车直接搜索</span>}
        />
        <GlassButton
          size="lg"
          className="steph-glass steph-glass-submit max-sm:!px-4"
          tint={SEARCH_GLASS_TINT}
          icon={<SearchIcon size={18} />}
          onClick={() => submit(queryRef.current)}
          aria-label="搜索"
        >
          {directUrl(query) ? '前往' : '搜索'}
        </GlassButton>
      </div>
    </div>
  )
}
