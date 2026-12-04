import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Local development: http://localhost:5173. If 5173 is busy Vite moves to the next free port;
  // the Laravel API accepts any localhost port while APP_ENV=local.
  server: { port: 5173, host: 'localhost' },
  preview: { port: 4173, host: 'localhost' },
})
