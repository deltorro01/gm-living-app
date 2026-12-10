import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { existsSync } from 'fs'

// `npm run preview` only: serve folder pages (e.g. /leeds/shipley ->
// dist/leeds/shipley/index.html, /privacy -> dist/privacy/index.html) the way
// Vercel does. Without this, Vite's preview server shows the home page for
// addresses without a trailing slash. Doesn't affect the build or the live site.
const folderPages = {
  name: 'folder-pages-in-preview',
  configurePreviewServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query = ''] = req.url.split('?')
      if (!path.endsWith('/') && !path.includes('.')) {
        const page = resolve(__dirname, 'dist', '.' + path, 'index.html')
        if (existsSync(page)) req.url = `${path}/index.html${query ? `?${query}` : ''}`
      }
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), folderPages],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        manchester: resolve(__dirname, 'manchester.html'),
        liverpool: resolve(__dirname, 'liverpool.html'),
        leeds: resolve(__dirname, 'leeds.html'),
        sheffield: resolve(__dirname, 'sheffield.html'),
        newcastle: resolve(__dirname, 'newcastle.html'),
      },
    },
  },
})
