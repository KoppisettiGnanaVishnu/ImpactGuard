import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // Sends every /api request to the Express server
    proxy: { '/api': 'http://localhost:5001' },
  },
})
