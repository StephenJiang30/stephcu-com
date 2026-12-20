import type { EngineId, Site, WallpaperId } from './types'

/** 与原站点一致的存储键，升级后老数据继续可用。 */
export const STORAGE = {
  sites: 'stephcu.sites.v4',
  engine: 'stephcu.engine.v4',
  wallpaper: 'stephcu.wallpaper.v1',
} as const

export const ENGINES: Record<
  EngineId,
  { action: string; name: string; placeholder: string; label: string }
> = {
  bing: { action: 'https://www.bing.com/search', name: 'q', placeholder: '用 Bing 搜索网页', label: 'Bing' },
  google: { action: 'https://www.google.com/search', name: 'q', placeholder: '用 Google 搜索网页', label: 'Google' },
  baidu: { action: 'https://www.baidu.com/s', name: 'wd', placeholder: '用 Baidu 搜索网页', label: 'Baidu' },
}

export const ENGINE_IDS = Object.keys(ENGINES) as EngineId[]

export const DEFAULT_SITES: Site[] = [
  { id: 'google', name: 'Google', url: 'https://www.google.com', icon: '' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', icon: '' },
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com', icon: '' },
  { id: 'github', name: 'GitHub', url: 'https://github.com', icon: '' },
  { id: 'youtube', name: 'YouTube', url: 'https://www.youtube.com', icon: '' },
  { id: 'netflix', name: 'Netflix', url: 'https://www.netflix.com', icon: '' },
  { id: 'apple-music', name: 'Apple Music', url: 'https://music.apple.com/cn/browse', icon: '' },
  { id: 'internet-archive', name: 'Internet Archive', url: 'https://archive.org', icon: '' },
  { id: 'bilibili', name: 'Bilibili', url: 'https://www.bilibili.com', icon: '' },
  { id: 'douyin', name: '抖音', url: 'https://www.douyin.com', icon: '' },
  { id: 'cnki', name: '中国知网', url: 'https://www.cnki.net', icon: '' },
  { id: 'yanweb', name: '科研工具', url: 'https://www.yanweb.top/', icon: '' },
  { id: 'zdic', name: '汉典', url: 'https://www.zdic.net', icon: '' },
  { id: 'shidianguji', name: '识典古籍', url: 'https://www.shidianguji.com/zh', icon: '' },
  {
    id: 'gzhu',
    name: '数字广大',
    url: 'https://webvpn.gzhu.edu.cn/https/77726476706e69737468656265737421fef256913e7e6f4a761dc7a99c406d36d9/up/view?m=up#act=portal/viewhome',
    icon: '',
  },
]

export const DEFAULT_WALLPAPER_SOURCE: WallpaperId = 'bing'

export const WALLPAPER_SOURCES: Record<WallpaperId, { name: string; link: string; hint?: string }> = {
  bing: { name: 'Bing 每日一图', link: 'https://www.bing.com/', hint: '每日一幅世界风景，跟随今天更新' },
  spotlight: { name: 'Windows Spotlight', link: 'https://support.microsoft.com/en-us/windows/experience/personalization/customize-the-lock-screen-in-windows', hint: '微软 Windows 锁屏原图，每日更新，可手动换图' },
  unsplash: { name: 'Unsplash 精选风景', link: 'https://unsplash.com/', hint: '精选山野、湖泊与森林，每日轮换' },
  picsum: { name: 'Lorem Picsum 每日摄影', link: 'https://picsum.photos/', hint: '每天一张随机摄影，让风景多点惊喜' },
  nasa: { name: 'NASA 精选宇宙', link: 'https://images.nasa.gov/', hint: '精选星云与星系，在深空之间轮换' },
  gradient: { name: '极简渐变', link: '', hint: '安静的蓝紫色调，无需等待图片加载' },
}

export const WALLPAPER_IDS = Object.keys(WALLPAPER_SOURCES) as WallpaperId[]

/** 精选直链图片：不依赖已下线的 Unsplash Source，也不需要 API key。 */
export const WALLPAPER_COLLECTIONS: Partial<Record<WallpaperId, string[]>> = {
  unsplash: [
    'https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=2560&q=85',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2560&q=85',
    'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=2560&q=85',
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=2560&q=85',
  ],
  nasa: [
    'https://images-assets.nasa.gov/image/carina_nebula/carina_nebula~large.jpg',
    'https://images-assets.nasa.gov/image/PIA26276/PIA26276~large.jpg',
    'https://images-assets.nasa.gov/image/PIA25434/PIA25434~large.jpg',
  ],
}
