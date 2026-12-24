import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  return {
    root: rootDir,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': rootDir,
      },
    },
    build: {
      // Build to the repository root `dist/` so the existing Render static-site
      // publish directory keeps working. `npm run build` also mirrors it into
      // `frontend/dist/` for static hosts configured with that publish path.
      outDir: path.resolve(rootDir, '..', 'dist'),
      emptyOutDir: true,
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('react-dom') || id.includes('/react/') || id.includes('/scheduler/')) return 'vendor-react';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('socket.io') || id.includes('engine.io') || id.includes('@socket.io/')) return 'vendor-socket';
            if (id.includes('framer-motion') || id.includes('motion-dom')) return 'vendor-motion';
            if (id.includes('pdfjs-dist')) return 'vendor-pdf';
            if (id.includes('pdf-lib') || id.includes('@pdf-lib/') || id.includes('/pako/')) return 'vendor-pdf-lib';
            if (id.includes('onnxruntime') || id.includes('@huggingface/transformers') || id.includes('@xenova/transformers')) return 'vendor-ml';
            if (id.includes('@google/genai')) return 'vendor-genai';
            if (id.includes('qrcode')) return 'vendor-qr';
            // Do not put the remaining packages into one catch-all chunk:
            // that would force every page to download/parse heavy lazy tool
            // dependencies (PDF, ML, etc.) and spike Total Blocking Time.
            return undefined;
          },
        },
      },
    },
    server: {
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
