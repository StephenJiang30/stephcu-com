import { createRoot } from 'react-dom/client'

import './index.css'
import App from './App'
import { installCssGlassFallback } from './lib/cssGlass'

installCssGlassFallback()

createRoot(document.getElementById('root')!).render(<App />)
