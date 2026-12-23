import { copyFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** GitHub Pages serves 404.html for unknown paths, so inner pages survive a refresh. */
const githubPagesFallback = (): Plugin => ({
  name: 'github-pages-fallback',
  apply: 'build',
  closeBundle: () => copyFileSync('dist/index.html', 'dist/404.html'),
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), githubPagesFallback()],
  base: '/FileMyTax.in/',
})
