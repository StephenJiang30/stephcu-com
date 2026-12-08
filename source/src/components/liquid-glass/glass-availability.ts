import { createContext } from 'react'

// The browser can composite a wallpaper that the WebGL snapshot cannot read.
export const GlassBackdropReadable = createContext(true)
