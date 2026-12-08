import { useState, type ChangeEvent, type DragEvent } from 'react'

import { GlassButton } from '@/components/liquid-glass'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { GlassInput } from '@/components/liquid-glass/glass-input'
import { GlassLayer } from '@/components/liquid-glass/glass-layer'
import { controlOptics, panelOptics } from '@/lib/glassAppearance'
import { toast } from '@/components/liquid-glass/glass-toast'
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, PencilIcon, RefreshIcon, TrashIcon } from '@/components/icons'
import { SiteIcon } from '@/components/SiteIcon'
import type { Site } from '@/lib/types'
import {
  createId,
  hostOf,
  isEmbeddedIcon,
  isHttpUrl,
  isIconUrl,
  normalizeIconUrl,
  normalizeUrl,
} from '@/lib/util'

const MAX_ICON_BYTES = 256 * 1024

export function SitesDialog({
  open,
  onOpenChange,
  sites,
  onCommit,
  onReset,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  sites: Site[]
  onCommit: (next: Site[]) => void
  onReset: () => Site[]
}) {
  const [editingId, setEditingId] = useState('')
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [icon, setIcon] = useState('')
  const [draggedId, setDraggedId] = useState<string | null>(null)

  const clearForm = () => {
    setEditingId('')
    setName('')
    setUrl('')
    setIcon('')
  }

  const beginEdit = (site: Site) => {
    setEditingId(site.id)
    setName(site.name)
    setUrl(site.url)
    setIcon(site.icon)
  }

  const submit = () => {
    const trimmedName = name.trim()
    const nextUrl = normalizeUrl(url)
    const nextIcon = icon.trim() ? normalizeIconUrl(icon) : ''

    if (!trimmedName) {
      toast('请输入站点名称')
      return
    }
    if (!isHttpUrl(nextUrl)) {
      toast('请输入有效链接')
      return
    }
    if (nextIcon && !isIconUrl(nextIcon)) {
      toast('请输入有效图标链接')
      return
    }
    if (sites.some((item) => item.url === nextUrl && item.id !== editingId)) {
      toast('该链接已存在')
      return
    }

    if (editingId) {
      onCommit(sites.map((item) => (item.id === editingId ? { ...item, name: trimmedName, url: nextUrl, icon: nextIcon } : item)))
      toast('已更新')
    } else {
      onCommit([...sites, { id: createId(), name: trimmedName, url: nextUrl, icon: nextIcon }])
      toast('已添加')
    }
    clearForm()
  }

  const remove = (site: Site) => {
    if (!window.confirm(`确定删除“${site.name}”吗？`)) return
    onCommit(sites.filter((item) => item.id !== site.id))
    if (editingId === site.id) clearForm()
    toast('已删除')
  }

  const move = (from: number, to: number) => {
    if (from < 0 || to < 0 || from >= sites.length || to >= sites.length || from === to) return
    const next = sites.slice()
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onCommit(next)
  }

  const reset = () => {
    if (!window.confirm('恢复全部默认站点？')) return
    onCommit(onReset())
    clearForm()
    toast('已恢复默认站点')
  }

  const onDrop = (event: DragEvent, targetId: string) => {
    event.preventDefault()
    if (!draggedId || draggedId === targetId) return
    const from = sites.findIndex((item) => item.id === draggedId)
    const to = sites.findIndex((item) => item.id === targetId)
    move(from, to)
    setDraggedId(null)
  }

  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    if (file.size > MAX_ICON_BYTES) {
      input.value = ''
      toast('图标不能超过 256 KB')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const value = String(reader.result || '')
      if (!isEmbeddedIcon(value)) {
        input.value = ''
        toast('请选择支持的图片格式')
        return
      }
      const probe = new Image()
      probe.onload = () => {
        setIcon(value)
        toast('已选用本地图标，保存后生效')
      }
      probe.onerror = () => {
        input.value = ''
        toast('无法读取图片，请更换文件')
      }
      probe.src = value
    }
    reader.onerror = () => toast('无法读取图片，请重试')
    reader.readAsDataURL(file)
  }

  return (
    <GlassDialog open={open} onOpenChange={onOpenChange}>
      <GlassDialogContent tint={0.56} blur={4} optics={panelOptics} className="steph-glass steph-glass-panel w-[min(30rem,calc(100vw-2rem))]">
        <GlassDialogTitle className="text-[22px] font-semibold tracking-tight">管理快捷入口</GlassDialogTitle>
        <GlassDialogDescription className="mt-1 text-[13px] text-white/60">
          {editingId ? '正在编辑选中站点' : '保存后会立即显示在首页'}
        </GlassDialogDescription>

        <div className="mt-4 grid gap-3">
          <label className="grid gap-1.5">
            <span className="text-[12px] text-white/60">名称</span>
            <GlassInput
              size="md"
              className="steph-glass w-full"
              tint={0.35}
              optics={controlOptics}
              value={name}
              onValueChange={setName}
              placeholder="站点名称"
              maxLength={40}
              autoComplete="off"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[12px] text-white/60">链接</span>
            <GlassInput
              size="md"
              className="steph-glass w-full"
              tint={0.35}
              optics={controlOptics}
              value={url}
              onValueChange={setUrl}
              placeholder="https://example.com"
              inputMode="url"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[12px] text-white/60">图标链接（可选）</span>
            <GlassInput
              size="md"
              className="steph-glass w-full"
              tint={0.35}
              optics={controlOptics}
              value={icon}
              onValueChange={setIcon}
              placeholder="https://example.com/icon.png"
              inputMode="url"
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-[12px] text-white/60">或上传本地图标（断网也可显示）</span>
            <div data-glass-host="" className="steph-glass rounded-xl border">
              <GlassLayer material="clear" tint={0.35} optics={controlOptics} swell={false} />
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/x-icon,image/vnd.microsoft.icon,.ico"
                onChange={onFile}
                className="steph-glass-file block w-full min-w-0 cursor-pointer rounded-xl px-2.5 py-2 text-[11px] text-white/85 file:mr-2 file:cursor-pointer file:rounded-lg file:border-0 file:px-2.5 file:py-1.5 file:text-[11px] file:text-white"
              />
            </div>
            <span className="text-[10px] text-white/40">支持 PNG、JPG、GIF、WebP、ICO，最大 256 KB</span>
          </label>

          <div className="flex items-center gap-2">
            <GlassButton size="md" className="steph-glass" tint={0.35} icon={<CheckIcon size={16} />} onClick={submit}>
              {editingId ? '更新' : '保存'}
            </GlassButton>
            <GlassButton size="md" className="steph-glass" tint={0.35} onClick={clearForm} pull={false}>
              清空
            </GlassButton>
          </div>
        </div>

        <div className="mt-5 flex min-h-0 flex-col">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] text-white/60">站点列表</span>
            <span className="text-[10px] text-white/35">拖动排序，或使用上下按钮</span>
          </div>
          <ul className="grid max-h-[38vh] gap-1.5 overflow-y-auto pr-1">
            {sites.map((site, index) => (
              <li
                key={site.id}
                draggable
                onDragStart={() => setDraggedId(site.id)}
                onDragEnd={() => setDraggedId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => onDrop(event, site.id)}
                className={`steph-glass-row flex items-center gap-2 rounded-xl border px-2 py-1.5 transition ${
                  draggedId === site.id ? 'opacity-45' : ''
                }`}
                data-editing={editingId === site.id ? '' : undefined}
              >
                <span className="grid size-8 shrink-0 cursor-grab place-items-center overflow-hidden rounded-lg bg-white/90">
                  <SiteIcon site={site} className="size-5 object-contain" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-medium text-white/90">{site.name}</span>
                  <span className="block truncate text-[10px] text-white/45">{hostOf(site.url)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <GlassButton
                    size="sm"
                    className="steph-glass w-8 !px-0"
                    icon={<ArrowUpIcon size={14} />}
                    aria-label={`上移 ${site.name}`}
                    disabled={index === 0}
                    pull={false}
                    onClick={() => move(index, index - 1)}
                  />
                  <GlassButton
                    size="sm"
                    className="steph-glass w-8 !px-0"
                    icon={<ArrowDownIcon size={14} />}
                    aria-label={`下移 ${site.name}`}
                    disabled={index === sites.length - 1}
                    pull={false}
                    onClick={() => move(index, index + 1)}
                  />
                  <GlassButton
                    size="sm"
                    className="steph-glass w-8 !px-0"
                    icon={<PencilIcon size={14} />}
                    aria-label={`编辑 ${site.name}`}
                    pull={false}
                    onClick={() => beginEdit(site)}
                  />
                  <GlassButton
                    size="sm"
                    className="steph-glass w-8 !px-0"
                    icon={<TrashIcon size={14} />}
                    aria-label={`删除 ${site.name}`}
                    pull={false}
                    onClick={() => remove(site)}
                  />
                </span>
              </li>
            ))}
            {!sites.length && (
              <li className="rounded-xl border border-dashed border-white/15 px-3 py-6 text-center text-[12px] text-white/45">
                还没有快捷入口，先在上面添加一个。
              </li>
            )}
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <GlassButton size="md" className="steph-glass" tint={0.35} icon={<RefreshIcon size={15} />} onClick={reset} pull={false}>
            恢复默认
          </GlassButton>
          <GlassDialogClose variant="quiet" data-glass-host="" className="steph-glass">
            <GlassLayer material="clear" tint={0.34} optics={controlOptics} swell={false} />
            完成
          </GlassDialogClose>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  )
}
