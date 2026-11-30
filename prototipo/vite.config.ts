// NOTA: o vite.config.ts original dependia de plugins internos do ambiente do Figma
// (overlay de erro, kit de stories) que não existem fora dele.
// Esta versão mantém só o que importa para rodar o protótipo localmente:
// React + Tailwind v4 + alias "@" → ./src. Nenhuma alteração visual.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
