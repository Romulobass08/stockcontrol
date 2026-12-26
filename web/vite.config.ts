import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'vercel' ? { envDir: false, envPrefix: [] } : {}),
  server: { port: 5177, strictPort: true, proxy: { '/api': process.env.STOCKCONTROL_PROXY_TARGET ?? 'http://127.0.0.1:3004' } },
}))
