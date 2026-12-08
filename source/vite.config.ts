import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  build: {
    // 打成单文件：CSS/JS 全部内联，动态 import 也并进主包
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  // GitHub Pages 会部署在 /<repo>/ 子路径下，相对路径对两者都成立
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(here, './src'),
    },
  },
})
