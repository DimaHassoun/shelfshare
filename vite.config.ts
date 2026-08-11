import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite' //1: add Tailwind plugin

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(),
    tailwindcss(), //1: //add Tailwind plugin
  ],
  
})
