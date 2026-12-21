import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const lib = (p: string) => fileURLToPath(new URL(`../../packages/product-configurator/src/${p}`, import.meta.url));

// The playground consumes the library from source for instant HMR.
// The packaged build is exercised separately by examples/consumer.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^product-configurator\/mug$/, replacement: lib('mug/index.ts') },
      { find: /^product-configurator\/styles\.css$/, replacement: lib('styles.css') },
      { find: /^product-configurator$/, replacement: lib('index.ts') },
    ],
    dedupe: ['react', 'react-dom', 'three', '@react-three/fiber', '@react-three/drei'],
  },
});
