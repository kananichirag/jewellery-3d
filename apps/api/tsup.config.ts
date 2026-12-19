import { defineConfig } from 'tsup';

// Bundle our workspace packages (TypeScript sources); keep npm dependencies external.
export default defineConfig({
  entry: ['src/index.ts', 'src/seed.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  splitting: false,
  noExternal: [/^@j3d\//],
});
