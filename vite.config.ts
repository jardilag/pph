import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig(({ mode }) => {
  const portable = mode === 'portable'
  return {
    plugins: [react(), portable && viteSingleFile({ outputFileName: 'Convive.html' })],
    base: './',
    build: portable
      ? { outDir: 'demo' }
      : {
          rollupOptions: {
            output: {
              manualChunks: {
                charts: ['recharts'],
                ui: ['@mui/material', '@emotion/react', '@emotion/styled'],
              },
            },
          },
        },
  }
})
