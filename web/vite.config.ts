import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  ...(mode === 'vercel' ? { envDir: false, envPrefix: [] } : {}),
  server: { port: 5177, strictPort: true },
}))
