import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Lê VITE_API_URL do .env da raiz do projeto.
  envDir: '..',
  // Só no `npm run dev`: /api é encaminhado ao backend local. O build de produção usa a URL relativa /api
  // (servida pelo Nginx) e não inclui este proxy.
  server: { port: 5173, proxy: { '/api': 'http://localhost:8080' } },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
