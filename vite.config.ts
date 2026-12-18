import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/src/data.json')) return 'catalog'
          if (id.includes('/node_modules/')) return 'vendor'
        },
      },
    },
  },
})
