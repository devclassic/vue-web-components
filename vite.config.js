import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue({ customElement: true })],
  base: './',
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    'process.env': '{}',
  },
  build: {
    minify: 'terser',
    terserOptions: {
      format: {
        comments: false,
      },
    },
    cssMinify: 'esbuild',
    lib: {
      entry: 'src/components.js',
      formats: ['es'],
      fileName: 'index',
    },
    rolldownOptions: {
      external: [],
    },
  },
})
