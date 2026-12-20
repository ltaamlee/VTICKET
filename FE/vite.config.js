import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/,
              priority: 30,
            },
            {
              name: 'pdf-vendor',
              test: /node_modules[\\/]pdfjs-dist[\\/]/,
              priority: 25,
            },
            {
              name: 'canvas-vendor',
              test: /node_modules[\\/](konva|react-konva|polygon-clipping)[\\/]/,
              priority: 24,
            },
            {
              name: 'chart-vendor',
              test: /node_modules[\\/](recharts|d3-[^\\/]+|victory-vendor)[\\/]/,
              priority: 23,
            },
            {
              name: 'editor-vendor',
              test: /node_modules[\\/](@tiptap|prosemirror-[^\\/]+)[\\/]/,
              priority: 22,
            },
            {
              name: 'editor-vendor',
              test: /node_modules[\\/]emoji-picker-react[\\/]/,
              priority: 22,
            },
            {
              name: 'vendor',
              test: /node_modules[\\/]/,
              priority: 1,
              maxSize: 400 * 1024,
            },
          ],
        },
      },
    },
  },
})
