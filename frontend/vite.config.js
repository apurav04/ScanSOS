import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Phone demo: the site is reached through an https Cloudflare tunnel (see start-scansos-phone.ps1).
    // Accept that tunnel hostname, and proxy legacy /p/{slug} links to the backend redirect as well.
    host: true,
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      },
      '/p': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})





