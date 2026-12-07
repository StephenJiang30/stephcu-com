export type Site = {
  id: string
  name: string
  url: string
  icon: string
}

export type EngineId = 'bing' | 'google' | 'baidu'

export type WallpaperId = 'spotlight' | 'bing' | 'unsplash' | 'picsum' | 'nasa' | 'gradient'

export type WallpaperSettings = {
  source: WallpaperId
  offsets: Record<string, number>
}

export type IpInfo = {
  ip: string
  region: string
  flag: string
}
