/**
 * 没有 WebGL2 时的液态玻璃兜底。
 *
 * 官方组件的玻璃是 WebGL2 画的：上下文创建失败、被浏览器禁用（省电/远程桌面/老显卡）、
 * 或运行中丢失时，组件只剩一层“磨砂纯色”。这里用 CSS + SVG 位移滤镜补一块**会折射**的玻璃：
 * 同一块 backdrop-filter 上叠一张按尺寸生成的倒角法线图，边缘把背景弯进来，配 1px 边光与投影。
 *
 * 只在 `html.lg-css-glass` 下生效，并且只作用于还没被引擎绘制出来的 host
 * （`[data-glass-host]:not([data-glass-ready])`）——引擎一旦画好，CSS 自动让位，互不打架。
 */

const SVGNS = 'http://www.w3.org/2000/svg'
const XLINK = 'http://www.w3.org/1999/xlink'

type Lens = { id: string; el: SVGFilterElement }
const cache = new Map<string, Lens>()
let seq = 0
let svgRoot: SVGSVGElement | null = null
let defs: SVGDefsElement | null = null
let observer: ResizeObserver | null = null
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
  if (!el.isConnected) return
  if (el.clientWidth < 12 || el.clientHeight < 12) return
  if (!supportsBackdropUrl()) return
  const radius = Math.min(
    parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0,
    el.clientWidth / 2,
    el.clientHeight / 2,
  )
  const lens = buildLens(Math.round(el.clientWidth), Math.round(el.clientHeight), Math.max(0, radius))
  if (!lens) return
  el.style.setProperty('--lg-lens', `url("#${lens.id}")`)
}

function attachAll(root: ParentNode) {
  root.querySelectorAll<HTMLElement>('[data-glass-host]').forEach((el) => {
    if (!observer) return
    observer.observe(el)
    apply(el)
  })
}

function activate() {
  const html = document.documentElement
  if (html.classList.contains('lg-glass')) return
  // 基础层：不合时机、不看 WebGL——每一块「引擎还没画出来」的表面都直接由 CSS 折射。
  // 引擎画好了，`[data-glass-ready]` 一出现，CSS 就自动让位给画布。
  html.classList.add('lg-glass')
  if (!observer) {
    observer = new ResizeObserver((entries) => {
      for (const entry of entries) apply(entry.target as HTMLElement)
    })
  }
  attachAll(document)
  // 后挂载的浮层（对话框、Toast）也要跟上
  new MutationObserver((records) => {
    for (const record of records) {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return
        const el = node as HTMLElement
        if (el.matches('[data-glass-host]')) {
          observer?.observe(el)
          apply(el)
        } else {
          attachAll(el)
        }
      })
    }
  }).observe(document.body, { childList: true, subtree: true })
}

/**
 * 图源不带 CORS（Spotlight / NASA）时，引擎的快照里没有这张图：整页压成 CSS 玻璃。
 * 其余情况保持「谁画出来谁用引擎，没画出来的由 CSS 顶住」。
 */
export function setCssGlass() {
  activate()
}

/** 启动兜底：无条件挂上基础层，剩下的交给「每块玻璃自己有没有被画出来」。 */
export function installCssGlassFallback() {
  if (started) return
  started = true
  const start = () => activate()
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
}
