import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/nexus-stop/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [],
      manifest: {
        name: 'NEXUS STOP', short_name: 'NEXUS STOP',
        description: 'Pense rápido. Jogue inteligente.',
        theme_color: '#090812', background_color: '#090812',
        display: 'standalone', orientation: 'portrait',
        icons: [
          { src: '/nexus-stop/pwa-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: '/nexus-stop/pwa-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' }
        ]
      }
    })
  ]
})
