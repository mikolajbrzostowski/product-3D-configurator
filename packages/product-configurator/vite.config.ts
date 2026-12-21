import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Everything React / Three related is a peer dependency and must never be bundled,
// otherwise consumers end up with duplicate React or Three.js instances.
const external = [/^react($|\/)/, /^react-dom($|\/)/, /^three($|\/)/, /^@react-three\//];

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: true,
    minify: false,
    lib: {
      entry: { index: 'src/index.ts', mug: 'src/mug/index.ts' },
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) => external.some((re) => re.test(id)),
      output: { chunkFileNames: 'chunks/[name]-[hash].js' },
    },
  },
});
