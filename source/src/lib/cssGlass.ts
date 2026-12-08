/**
 * 没有 WebGL2 时的液态玻璃兜底。
 *
 * 官方组件的玻璃是 WebGL2 画的：上下文创建失败、被浏览器禁用（省电/远程桌面/老显卡）、
 * 或运行中丢失时，组件只剩一层“磨砂纯色”。这里用 CSS + SVG 位移滤镜补一块**会折射**的玻璃：
 * 同一块 backdrop-filter 上叠一张按尺寸生成的倒角法线图，边缘把背景弯进来，配 1px 边光与投影。
 *
 * CSS 只在控件没有 WebGL 画布时使用位移滤镜。
 */

const SVGNS = 'http://www.w3.org/2000/svg'
const XLINK = 'http://www.w3.org/1999/xlink'

type Lens = { id: string; el: SVGFilterElement }
const cache = new Map<string, Lens>()
let seq = 0
let svgRoot: SVGSVGElement | null = null
let defs: SVGDefsElement | null = null
let started = false

function ensureDefs() {
  if (svgRoot && svgRoot.isConnected) return
  svgRoot = document.createElementNS(SVGNS, 'svg')
  svgRoot.setAttribute('aria-hidden', 'true')
  svgRoot.setAttribute('width', '0')
  svgRoot.setAttribute('height', '0')
  svgRoot.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;'
  defs = document.createElementNS(SVGNS, 'defs')
  svgRoot.appendChild(defs)
  document.body.appendChild(svgRoot)
}

/** 圆角矩形的倒角法线图：R/G 编码 x/y 位移，128 为不偏移。 */
function buildLens(w: number, h: number, radius: number): Lens | null {
  const key = `${w}x${h}x${radius}`
  const hit = cache.get(key)
  if (hit) return hit

  const minSide = Math.min(w, h)
  const bezel = Math.max(6, Math.min(26, minSide * 0.34))
  const bend = Math.max(2, Math.min(16, minSide * 0.3))

  const ratio = Math.min(1, 240 / Math.max(w, h))
  const cw = Math.max(2, Math.round(w * ratio))
  const ch = Math.max(2, Math.round(h * ratio))
  const canvas = document.createElement('canvas')
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const img = ctx.createImageData(cw, ch)
  const data = img.data
  const hw = w / 2
  const hh = h / 2
  const rr = Math.max(0, Math.min(radius, hw, hh))

  for (let y = 0; y < ch; y++) {
    const py = (y + 0.5) / ratio - hh
    for (let x = 0; x < cw; x++) {
      const px = (x + 0.5) / ratio - hw
      const qx = Math.abs(px) - (hw - rr)
      const qy = Math.abs(py) - (hh - rr)
      const ax = Math.max(qx, 0)
      const ay = Math.max(qy, 0)
      const len = Math.sqrt(ax * ax + ay * ay)
      const sd = len + Math.min(Math.max(qx, qy), 0) - rr
      const depth = -sd
      let nx = 0
      let ny = 0
      if (len > 1e-5) {
        nx = (ax / len) * (px < 0 ? -1 : 1)
        ny = (ay / len) * (py < 0 ? -1 : 1)
      } else if (qx > qy) nx = px < 0 ? -1 : 1
      else ny = py < 0 ? -1 : 1
      let mag = 0
      if (depth > 0 && depth < bezel) mag = Math.pow(1 - depth / bezel, 1.6)
      const i = (y * cw + x) * 4
      data[i] = Math.max(0, Math.min(255, Math.round(128 - nx * mag * 127)))
      data[i + 1] = Math.max(0, Math.min(255, Math.round(128 - ny * mag * 127)))
      data[i + 2] = 128
      data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  ensureDefs()
  const id = `lg-fb-lens-${seq++}`
  const filter = document.createElementNS(SVGNS, 'filter')
  for (const [k, v] of Object.entries({
    id,
    x: '0',
    y: '0',
    width: String(w),
    height: String(h),
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
  }))
    filter.setAttribute(k, v)

  const url = canvas.toDataURL()
  const feImage = document.createElementNS(SVGNS, 'feImage')
  feImage.setAttribute('href', url)
  feImage.setAttributeNS(XLINK, 'xlink:href', url)
  feImage.setAttribute('x', '0')
  feImage.setAttribute('y', '0')
  feImage.setAttribute('width', String(w))
  feImage.setAttribute('height', String(h))
  feImage.setAttribute('preserveAspectRatio', 'none')
  feImage.setAttribute('result', 'map')

  const disp = document.createElementNS(SVGNS, 'feDisplacementMap')
  disp.setAttribute('in', 'SourceGraphic')
  disp.setAttribute('in2', 'map')
  disp.setAttribute('scale', String(bend * 2))
  disp.setAttribute('xChannelSelector', 'R')
  disp.setAttribute('yChannelSelector', 'G')

  filter.append(feImage, disp)
  defs!.appendChild(filter)

  const lens = { id, el: filter }
  cache.set(key, lens)
  return lens
}

/** 这个浏览器能不能真的用 url(#filter) 去折射背景。 */
function supportsBackdropUrl(): boolean {
  try {
    return CSS.supports('backdrop-filter', 'url(#x)') || CSS.supports('-webkit-backdrop-filter', 'url(#x)')
  } catch {
    return false
  }
}

function apply(el: HTMLElement) {
  if (!el.isConnected || el.hasAttribute('data-glass-ready')) return
  if (el.clientWidth < 12 || el.clientHeight < 12) return
  const radius = Math.min(
    parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    el.clientWidth / 2,
    el.clientHeight / 2,
  )
  const lens = buildLens(Math.round(el.clientWidth), Math.round(el.clientHeight), Math.max(0, radius))
  if (!lens) return
  el.style.setProperty('--lg-lens', `url("#${lens.id}")`)
}

const surface = '.steph-glass[data-glass-host], .steph-glass-search > [data-glass-host], .steph-glass-tabs > [data-glass-tab-surface]'
const wallpaperCard = '[data-glass-wallpaper-fallback]'
const wallpaperLayer = '[data-wallpaper]'

function visitSurfaces(node: Node, visit: (el: HTMLElement) => void) {
  if (!(node instanceof HTMLElement)) return
  if (node.matches(surface)) visit(node)
  node.querySelectorAll<HTMLElement>(surface).forEach(visit)
}

function activate() {
  if (typeof ResizeObserver !== 'function') return
  const backdropUrl = supportsBackdropUrl()
  const imageFilter = CSS.supports('filter', 'url(#x)')
  let frame = 0
  let wallpaper: HTMLElement | null = null

  const updateCrops = () => {
    frame = 0
    if (!wallpaper) return
    const cards = document.querySelectorAll<HTMLElement>(`${wallpaperCard}:not([data-glass-ready])`)
    if (!cards.length) return
    const box = wallpaper.getBoundingClientRect()
    const photo = wallpaper.querySelector('img')
    if (!box.width || !box.height || (photo && !photo.naturalWidth)) return
    const scale = photo ? Math.max(box.width / photo.naturalWidth, box.height / photo.naturalHeight) : 1
    const width = photo ? photo.naturalWidth * scale : box.width
    const height = photo ? photo.naturalHeight * scale : box.height
    const left = box.left + (box.width - width) / 2
    const top = box.top + (box.height - height) / 2
    const crops = Array.from(cards, card => ({ card, box: card.getBoundingClientRect() }))
    const edgeZoom = 1.14
    for (const { card, box } of crops) {
      const x = left - box.left - card.clientLeft
      const y = top - box.top - card.clientTop
      card.style.setProperty('--wallpaper-crop-size', `${width}px ${height}px`)
      card.style.setProperty('--wallpaper-crop-position', `${x}px ${y}px`)
      card.style.setProperty('--wallpaper-edge-size', `${width * edgeZoom}px ${height * edgeZoom}px`)
      card.style.setProperty('--wallpaper-edge-position', `${x * edgeZoom - card.clientWidth * (edgeZoom - 1) / 2}px ${y * edgeZoom - card.clientHeight * (edgeZoom - 1) / 2}px`)
      card.dataset.wallpaperCrop = ''
    }
  }
  const scheduleCrops = () => {
    if (!frame) frame = requestAnimationFrame(updateCrops)
  }

  const observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const el = entry.target as HTMLElement
      const card = el.matches(wallpaperCard)
      if (card || el === wallpaper) scheduleCrops()
      if (el !== wallpaper && (backdropUrl || (card && imageFilter))) apply(el)
    }
  })
  const attach = (el: HTMLElement) => {
    if (backdropUrl || el.matches(wallpaperCard)) observer.observe(el)
  }
  const findWallpaper = () => {
    const next = document.querySelector<HTMLElement>(wallpaperLayer)
    if (next !== wallpaper) {
      if (wallpaper) observer.unobserve(wallpaper)
      if (next) observer.observe(next)
      wallpaper = next
    }
    scheduleCrops()
  }
  visitSurfaces(document.body, attach)
  findWallpaper()
  document.addEventListener('load', (event) => {
    if (event.target instanceof HTMLImageElement && event.target.parentElement === wallpaper) scheduleCrops()
  }, true)
  new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') {
        const el = record.target as HTMLElement
        if (el.hasAttribute('data-glass-ready')) continue
        if (el.matches(wallpaperCard)) {
          if (imageFilter) apply(el)
          scheduleCrops()
        } else if (backdropUrl && el.matches(surface)) apply(el)
        continue
      }
      if (!wallpaper?.isConnected) findWallpaper()
      else if (record.target === wallpaper) scheduleCrops()
      record.removedNodes.forEach((node) => {
        visitSurfaces(node, (el) => {
          if (!el.isConnected) observer.unobserve(el)
        })
      })
      record.addedNodes.forEach((node) => visitSurfaces(node, attach))
    }
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ['data-glass-ready'] })
}

export function installCssGlassFallback() {
  if (started) return
  started = true
  const start = () => activate()
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
}
