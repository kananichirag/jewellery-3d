import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/** Obfuscate our own viewer code in production builds (MASTER_PLAN §9.3). Libraries are left alone. */
function obfuscate(): Plugin {
  return {
    name: 'j3d-obfuscate',
    apply: 'build',
    enforce: 'post',
    async renderChunk(code, chunk) {
      if (!chunk.fileName.includes('index') && !chunk.fileName.includes('fetcher')) return null;
      const { default: Obf } = await import('javascript-obfuscator');
      const res = Obf.obfuscate(code, {
        compact: true,
        stringArray: true,
        stringArrayThreshold: 0.5,
        identifierNamesGenerator: 'hexadecimal',
        controlFlowFlattening: false, // keep the render loop fast
        selfDefending: false,
        sourceMap: false,
      });
      return { code: res.getObfuscatedCode(), map: null };
    },
  };
}

export default defineConfig(({ mode, command }) => {
  // Read VITE_* from the repo-root .env
  const env = loadEnv(mode, '../../', 'VITE_');
  return {
    envDir: '../../',
    plugins: [react(), obfuscate()],
    define: {
      __API__: JSON.stringify(env.VITE_API_ORIGIN ?? 'http://localhost:4000'),
      // Dev server only: /demo?demo opens the landing-page showcase ring without the API. Empty (and dead code) in builds.
      __DEMO_DIR__: JSON.stringify(command === 'serve' ? `/@fs${resolve(__dirname, '../web/public/showcase')}` : ''),
    },
    build: {
      sourcemap: false,
      target: 'es2022',
      rollupOptions: {
        output: { manualChunks: { three: ['three'], r3f: ['@react-three/fiber', '@react-three/drei', '@react-three/postprocessing'] } },
      },
    },
    worker: { format: 'es' },
    server: { port: 5173 },
  };
});
