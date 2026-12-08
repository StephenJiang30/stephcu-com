import { useRef, useState } from 'react'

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

const ENGINE_ICON: Record<EngineId, string> = {
  bing: 'B',
  google: 'G',
  baidu: '百',
}

function EngineDot({ engine }: { engine: EngineId }) {
  const tint =
    engine === 'bing' ? '#0aa1e0' : engine === 'google' ? '#ea4335' : '#2932e1'
  return (
    <span
      aria-hidden
      className="grid size-5 place-items-center rounded-[6px] text-[11px] font-bold text-white"
      style={{ background: tint }}
    >
      {ENGINE_ICON[engine]}
    </span>
  )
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
    icon: <EngineDot engine={engine} />,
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
      className="flex w-full flex-col items-center gap-3"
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
          icon: <EngineDot engine={id} />,
        }))}
        value={engine}
        onValueChange={(value) => onEngine(value)}
        size="md"
        className="steph-glass [&_button]:!text-white [&_span]:[text-shadow:0_1px_3px_rgba(2,10,26,.55)]"
        highlightClassName="steph-glass-selection"
      />

      <div className="flex w-full items-center gap-2.5">
        <GlassSearch
          key={engine}
          label="搜索网页"
          placeholder={ENGINES[engine].placeholder}
          className="steph-glass-search w-full"
          layers={[layer]}
          tint={0.38}
          blur={1.5}
          optics={controlOptics}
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
          className="steph-glass"
          tint={0.25}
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
