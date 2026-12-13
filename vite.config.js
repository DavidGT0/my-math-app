import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// GitHub Pages serves the site from /my-math-app/, while the Android app
// loads the files locally, so it needs relative paths ('npm run build:android').
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === 'android' ? './' : '/my-math-app/',
}))
