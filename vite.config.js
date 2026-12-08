import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // GitHub Pages phục vụ web ở /<tên-repo>/ — workflow deploy truyền BASE_PATH vào
  base: process.env.BASE_PATH || '/',
  // Cố định cổng: phải khớp "Authorized JavaScript origins" của OAuth Client
  server: { port: 5173, strictPort: true },
})
