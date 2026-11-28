import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        manchester: resolve(__dirname, 'manchester.html'),
        liverpool: resolve(__dirname, 'liverpool.html'),
        leeds: resolve(__dirname, 'leeds.html'),
      },
    },
  },
})